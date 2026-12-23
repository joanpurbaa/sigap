// App state: accepted packages → merged points/announcements. Persisted as RAW signed strings and
// re-verified on every launch, so a tampered file on disk can never put data on screen.
import { File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

import { BUNDLED_PACKAGE } from '@/data/bundled-package';
import { applyUpdate, type VerifiedUpdate } from '@/features/officer-wire';
import { verifyPackage, verifyUpdate } from '@/features/verify';
import type { Announcement, Point, Verified } from './types';

export type Via = 'bawaan' | 'qr' | 'mesh' | 'sms';
type Accepted = Verified & { receivedAt: number; via: Via };
export type AcceptedUpdate = VerifiedUpdate & { receivedAt: number };
type Persisted = { onboarded: boolean; packages: { raw: string; receivedAt: number; via: Via }[]; updates?: { raw: string; receivedAt: number }[] };

export type AppState = {
  ready: boolean;
  onboarded: boolean;
  accepted: Accepted[];
  points: Point[];
  announcements: Announcement[];
  latest?: Accepted;
  updates: AcceptedUpdate[]; // officer updates, oldest first
  revoked: string[]; // officer keys BPBD withdrew
};

const file = new File(Paths.document, 'sigap-state.json');
let state: AppState = { ready: false, onboarded: false, accepted: [], points: [], announcements: [], updates: [], revoked: [] };
const listeners = new Set<() => void>();

function derive(onboarded: boolean, accepted: Accepted[], received: AcceptedUpdate[]): AppState {
  const byId = new Map<string, Point>();
  const ann = new Map<string, Announcement>();
  const sorted = [...accepted].sort((a, b) => a.pkg.id - b.pkg.id);
  for (const { pkg } of sorted) {
    // full package replaces the set; delta upserts. Only the newest delta keeps its change marker.
    if (pkg.kind === 'full') { byId.clear(); ann.clear(); }
    for (const p of byId.values()) delete p.change;
    for (const p of pkg.points) byId.set(p.id, { ...p });
    for (const a of pkg.announcements) ann.set(a.id, a);
  }
  // A newer full package outranks every officer update before it: BPBD has the last word.
  const revoked = sorted.flatMap(({ pkg }) => pkg.revoked ?? []);
  const base = Date.parse(sorted.findLast(({ pkg }) => pkg.kind === 'full')?.pkg.issuedAt ?? '') || 0;
  const updates = received.filter((u) => !revoked.includes(u.cert.pub)).sort((a, b) => a.update.at - b.update.at);
  for (const u of updates) if (u.update.at > base) applyUpdate(byId, u);
  return {
    ready: true,
    onboarded,
    accepted: sorted,
    points: [...byId.values()],
    announcements: [...ann.values()].sort((a, b) => b.at.localeCompare(a.at)),
    latest: sorted.at(-1),
    updates,
    revoked,
  };
}

function set(next: AppState) {
  state = next;
  const data: Persisted = { onboarded: next.onboarded, packages: next.accepted.map(({ raw, receivedAt, via }) => ({ raw, receivedAt, via })),
    updates: next.updates.map(({ raw, receivedAt }) => ({ raw, receivedAt })) };
  file.write(JSON.stringify(data));
  listeners.forEach((l) => l());
}

export function loadState() {
  let saved: Persisted = { onboarded: false, packages: [] };
  try {
    if (file.exists) saved = JSON.parse(file.textSync());
  } catch {} // corrupt file = first run; packages come back via QR/mesh
  const accepted: Accepted[] = [];
  for (const s of saved.packages) {
    const r = verifyPackage(s.raw);
    if (r.ok) accepted.push({ ...r.value, receivedAt: s.receivedAt, via: s.via });
  }
  const updates: AcceptedUpdate[] = [];
  for (const s of saved.updates ?? []) {
    const r = verifyUpdate(s.raw, s.receivedAt); // the key only had to be valid when the update arrived
    if (r.ok) updates.push({ ...r.value, receivedAt: s.receivedAt });
  }
  // a new APK ships newer official data: adopt the bundled package once if it outranks everything on disk
  if (saved.onboarded) {
    const r = verifyPackage(BUNDLED_PACKAGE);
    if (r.ok && r.value.pkg.id > Math.max(-Infinity, ...accepted.map((a) => a.pkg.id))) {
      const receivedAt = Date.now();
      accepted.push({ ...r.value, receivedAt, via: 'bawaan' });
      file.write(JSON.stringify({ ...saved, packages: [...saved.packages, { raw: r.value.raw, receivedAt, via: 'bawaan' }] }));
    }
  }
  state = derive(saved.onboarded, accepted, updates);
  listeners.forEach((l) => l());
}

/** Adds a package that ALREADY passed verifyPackage. Same id twice = no-op. */
export function acceptPackage(v: Verified, via: Via) {
  if (state.accepted.some((a) => a.pkg.id === v.pkg.id)) return false;
  set(derive(state.onboarded, [...state.accepted, { ...v, receivedAt: Date.now(), via }], state.updates));
  return true;
}

/** Adds an officer update that ALREADY passed verifyUpdate. */
export function acceptUpdate(v: VerifiedUpdate): 'new' | 'dup' | 'revoked' {
  if (state.revoked.includes(v.cert.pub)) return 'revoked';
  if (state.updates.some((u) => u.raw === v.raw)) return 'dup';
  set(derive(state.onboarded, state.accepted, [...state.updates, { ...v, receivedAt: Date.now() }].slice(-200)));
  return 'new';
}

/** Onboarding step 3: the package shipped inside the APK goes through the same Ed25519 gate as a scanned one. */
export function finishOnboarding() {
  const r = verifyPackage(BUNDLED_PACKAGE);
  const accepted = r.ok && !state.accepted.length ? [{ ...r.value, receivedAt: Date.now(), via: 'bawaan' as const }] : state.accepted;
  set(derive(true, accepted, state.updates));
}


const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useAppState = () => useSyncExternalStore(subscribe, () => state);
export const isRevoked = (pub: string) => state.revoked.includes(pub);
export const getPoint = (id: string) => state.points.find((p) => p.id === id);
