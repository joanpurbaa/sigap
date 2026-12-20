// W-10 Grup Keluarga state. Own file (sigap-family.json) = trust boundary separate from sigap-state.json:
// nothing in here can reach the map or the BPBD announcements. Max 1 group per app, group-only (no DM).
import { bytesToHex } from '@noble/hashes/utils.js';
import { getRandomBytes } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

import { checkProof, type Envelope, expired, groupHash, MAX_TEXT, open, openInvite, otpFrom, seal, sealInvite } from '@/features/family-crypto';

export type Member = { id: string; name: string; joinedAt: number; creator?: boolean };
export type MsgKind = 'text' | 'aman' | 'bantuan' | 'join';
export type Delivery = 'stored' | 'relay' | 'sent'; // UI: Tersimpan di HP → Estafet Mesh → Terkirim
export type Msg = { id: string; from: string; name: string; kind: MsgKind; text: string; at: number; delivery?: Delivery };
export type Group = { name: string; key: string; hash: string; me: string; members: Member[]; messages: Msg[] };
/** Creator's OTP lobby. `pending` = group not created yet (needs ≥ 2 people). */
export type Lobby = { otp: string; expiresAt: number; fails: number; pending?: { name: string; key: string; me: Member } };
export type Joining = { name: string; otp: string; nonce: string; error?: string };
export type FamilyState = {
  nodeId: string; group?: Group; lobby?: Lobby; joining?: Joining;
  buffer: Envelope[]; seen: string[]; peers: number; meshError?: string;
};

const OTP_MS = 5 * 60_000;
const file = new File(Paths.document, 'sigap-family.json');
const hex = (n: number) => bytesToHex(getRandomBytes(n));
let state: FamilyState = { nodeId: '', buffer: [], seen: [], peers: 0 };
const listeners = new Set<() => void>();

function set(patch: Partial<FamilyState>, persist = true) {
  state = { ...state, ...patch };
  if (persist) {
    const now = Date.now();
    const { nodeId, group, buffer, seen } = state;
    file.write(JSON.stringify({ nodeId, group, buffer: buffer.filter((e) => !expired(e, now)).slice(-200), seen: seen.slice(-1000) }));
  }
  listeners.forEach((l) => l());
}

export function loadFamily() {
  let saved: Partial<FamilyState> = {};
  try {
    if (file.exists) saved = JSON.parse(file.textSync());
  } catch {} // corrupt file = no group; family re-pairs with a new OTP
  state = { buffer: [], seen: [], ...saved, nodeId: saved.nodeId || hex(4), peers: 0 };
}

export const lobbyOpen = (s = state) => !!s.lobby && s.lobby.expiresAt > Date.now();
const me = () => state.group?.members.find((m) => m.id === state.nodeId);

// ── Creator ──────────────────────────────────────────────────────────────
export function createLobby(groupName: string, myName: string) {
  const now = Date.now();
  set({ lobby: { otp: otpFrom(getRandomBytes(4)), expiresAt: now + OTP_MS, fails: 0,
    pending: { name: groupName.trim(), key: hex(32), me: { id: state.nodeId, name: myName.trim(), joinedAt: now, creator: true } } } }, false);
}
/** Fresh 5-minute OTP: K6 Tambah Anggota, or renewing an expired K3 code (keeps the pending group). */
export const newOtp = () => set({ lobby: { ...state.lobby, otp: otpFrom(getRandomBytes(4)), expiresAt: Date.now() + OTP_MS, fails: 0 } }, false);
export const closeLobby = () => set({ lobby: undefined }, false);

/** Host side of the handshake. Returns the sealed invite, or null (wrong/expired OTP). 5 wrong proofs lock the lobby. */
export function hostJoin(name: string, node: string, nonce: string, proof: string) {
  const l = state.lobby;
  if (!l || !lobbyOpen()) return null;
  if (!checkProof(l.otp, nonce, proof)) {
    set({ lobby: l.fails >= 4 ? undefined : { ...l, fails: l.fails + 1 } }, false);
    return null;
  }
  const g: Group = state.group ?? { name: l.pending!.name, key: l.pending!.key, hash: groupHash(l.pending!.key), me: state.nodeId, members: [l.pending!.me], messages: [] };
  const member = { id: node, name: name.trim().slice(0, 24), joinedAt: Date.now() };
  const members = [...g.members.filter((m) => m.id !== node), member];
  set({ group: { ...g, members }, lobby: { ...l, pending: undefined } }); // ≥ 2 people: the group exists now
  post('join', member.name, member);
  return sealInvite(l.otp, nonce, getRandomBytes(24), JSON.stringify({ name: g.name, key: g.key, members }));
}

// ── Joiner ───────────────────────────────────────────────────────────────
export const startJoin = (name: string, otp: string) => set({ joining: { name: name.trim(), otp, nonce: hex(8) } }, false);
export const cancelJoin = () => set({ joining: undefined }, false);
export const joinFailed = (error: string) => state.joining && set({ joining: { ...state.joining, error } }, false);

export function acceptInvite(box: { n: string; c: string }) {
  const j = state.joining;
  const plain = j && openInvite(j.otp, j.nonce, box);
  if (!plain) return joinFailed('Kode OTP salah atau sudah tidak berlaku.');
  const { name, key, members } = JSON.parse(plain) as Pick<Group, 'name' | 'key' | 'members'>;
  set({ group: { name, key, hash: groupHash(key), me: state.nodeId, members, messages: [] }, joining: undefined });
}

// ── Messages ─────────────────────────────────────────────────────────────
/** Seal + queue. `join` carries the new member so every phone learns the roster. */
export function post(kind: MsgKind, text: string, member?: Member) {
  const g = state.group;
  const self = me();
  if (!g || !self) return;
  const msg: Msg = { id: hex(8), from: self.id, name: self.name, kind, text: text.trim().slice(0, MAX_TEXT), at: Date.now() };
  const env = seal(g.key, JSON.stringify({ ...msg, member }), getRandomBytes(24), msg.id, msg.at);
  const shown = kind === 'join' ? [] : [{ ...msg, delivery: 'stored' as const }];
  set({ group: { ...g, messages: [...g.messages, ...shown] }, buffer: [...state.buffer, env], seen: [...state.seen, msg.id] });
}

/** Any envelope from a peer. Ours → decrypt; anyone else's → keep sealed and carry it on (Blind Relay). */
export function receive(e: Envelope) {
  if (state.seen.includes(e.msgId) || expired(e, Date.now())) return;
  const g = state.group;
  let group = g;
  if (g && e.groupHash === g.hash) {
    const plain = open(g.key, e);
    if (!plain) return; // same tag, wrong key/tampered: drop, do not relay
    const { member, ...msg } = JSON.parse(plain) as Msg & { member?: Member };
    const members = member && !g.members.some((m) => m.id === member.id) ? [...g.members, member] : g.members;
    group = { ...g, members, messages: msg.kind === 'join' ? g.messages : [...g.messages, msg].sort((a, b) => a.at - b.at) };
  }
  set({ group, buffer: [...state.buffer, e], seen: [...state.seen, e.msgId] });
}

/** Own message handed to a peer: member peer = Terkirim, any other Sigap phone = Estafet Mesh. */
export function markDelivered(msgId: string, how: 'relay' | 'sent') {
  const g = state.group;
  const m = g?.messages.find((x) => x.id === msgId && x.from === state.nodeId);
  if (!g || !m || m.delivery === 'sent' || m.delivery === how) return;
  set({ group: { ...g, messages: g.messages.map((x) => (x === m ? { ...x, delivery: how } : x)) } });
}

export function leaveGroup() {
  const hash = state.group?.hash;
  set({ group: undefined, lobby: undefined, buffer: state.buffer.filter((e) => e.groupHash !== hash) });
}

export const setMesh = (peers: number, meshError?: string) => set({ peers, meshError }, false);
export const getFamily = () => state;
export const subscribeFamily = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useFamily = () => useSyncExternalStore(subscribeFamily, () => state);
