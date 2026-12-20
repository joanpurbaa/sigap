// W-10 transport: Android Nearby Connections, P2P_CLUSTER (many-to-many, ~10–50 m, no internet).
// Endpoint name = "SG1|<nodeId>|<groupHash or ->|<L if an OTP lobby is open>". Every Sigap phone in a group
// gossips ALL envelopes it carries (its own + other families', still sealed) = Blind Relay.
// ponytail: runs only while the app is in the foreground and this phone is in/creating/joining a group;
// phones without a group do not relay yet. Background relay needs a foreground service (dev build plugin).
import { PermissionsAndroid, Platform } from 'react-native';

import { acceptInvite, getFamily, hostJoin, joinFailed, lobbyOpen, markDelivered, receive, setMesh, subscribeFamily, type FamilyState } from '@/data/family';
import { type Envelope, joinProof } from '@/features/family-crypto';

type Nearby = typeof import('expo-nearby-connections');
type Peer = { node: string; hash: string; lobby: boolean };
type Wire = { t: 'join'; name: string; node: string; nonce: string; proof: string } | { t: 'invite'; box: { n: string; c: string } } | { t: 'nope' } | { t: 'env'; e: Envelope };

let nb: Nearby | undefined;
let started: Promise<void> | undefined;
let adName = '';
const peers = new Map<string, Peer>(); // connected endpointId → peer
const sentTo = new Map<string, Set<string>>(); // endpointId → msgIds already pushed

const parse = (name: string): Peer | null => {
  const [p, node, hash, l] = name.split('|');
  return p === 'SG1' && node ? { node, hash, lobby: l === 'L' } : null;
};
const nameOf = (s: FamilyState) => `SG1|${s.nodeId}|${s.group?.hash ?? '-'}|${lobbyOpen(s) ? 'L' : '-'}`;
const active = (s: FamilyState) => !!(s.group || s.lobby || s.joining);
const send = (endpoint: string, w: Wire) => nb!.sendText(endpoint, JSON.stringify(w)).catch(() => {});

async function grant() {
  if (Platform.OS !== 'android') return true;
  const P = PermissionsAndroid.PERMISSIONS;
  const v = Number(Platform.Version);
  const need: (typeof P)[keyof typeof P][] = v >= 31 ? [P.BLUETOOTH_SCAN, P.BLUETOOTH_ADVERTISE, P.BLUETOOTH_CONNECT, P.ACCESS_FINE_LOCATION] : [P.ACCESS_FINE_LOCATION];
  if (v >= 33) need.push(P.NEARBY_WIFI_DEVICES);
  const r = await PermissionsAndroid.requestMultiple(need);
  return need.every((p) => r[p] === PermissionsAndroid.RESULTS.GRANTED);
}

/** Push every carried envelope this peer has not had yet; own ones get their honest delivery label. */
function gossip() {
  const s = getFamily();
  for (const [endpoint, peer] of peers) {
    const done = sentTo.get(endpoint) ?? new Set<string>();
    sentTo.set(endpoint, done);
    for (const e of s.buffer) {
      if (done.has(e.msgId)) continue;
      done.add(e.msgId);
      send(endpoint, { t: 'env', e: { ...e, hopCount: e.hopCount + 1 } });
      markDelivered(e.msgId, peer.hash === s.group?.hash ? 'sent' : 'relay');
    }
  }
}

async function readvertise() {
  const s = getFamily();
  if (!nb) return;
  const name = active(s) ? nameOf(s) : '';
  if (name === adName) return gossip();
  adName = name;
  await Promise.allSettled([nb.stopAdvertise(), nb.stopDiscovery()]);
  if (!name) {
    peers.clear();
    await nb.disconnect().catch(() => {});
    return setMesh(0);
  }
  try {
    await nb.startAdvertise(name, nb.Strategy.P2P_CLUSTER);
    await nb.startDiscovery(name, nb.Strategy.P2P_CLUSTER);
    setMesh(peers.size);
  } catch {
    setMesh(0, 'Nearby tidak bisa dinyalakan. Nyalakan Bluetooth & Lokasi, lalu coba lagi.');
  }
}

function onText(endpoint: string, text: string) {
  let w: Wire;
  try {
    w = JSON.parse(text);
  } catch {
    return;
  }
  if (w.t === 'env') return receive(w.e);
  if (w.t === 'join') {
    const box = hostJoin(w.name, w.node, w.nonce, w.proof);
    return send(endpoint, box ? { t: 'invite', box } : { t: 'nope' });
  }
  if (w.t === 'invite') return acceptInvite(w.box);
  if (w.t === 'nope') joinFailed('Kode OTP salah atau sudah tidak berlaku.');
}

function onConnected(endpoint: string, name: string) {
  const peer = parse(name);
  if (!peer) return nb!.disconnect(endpoint);
  peers.set(endpoint, peer);
  setMesh(peers.size, getFamily().meshError);
  const j = getFamily().joining;
  if (j && peer.lobby) send(endpoint, { t: 'join', name: j.name, node: getFamily().nodeId, nonce: j.nonce, proof: joinProof(j.otp, j.nonce) });
  gossip();
}

/** Idempotent. Asks for Bluetooth/Nearby permission the first time, then follows the family store. */
export function ensureFamilyMesh() {
  started ??= (async () => {
    try {
      nb = await import('expo-nearby-connections');
    } catch {
      return setMesh(0, 'Nearby belum ada di build ini. Pasang ulang aplikasi (dev build).');
    }
    if (!(await grant())) return setMesh(0, 'Izin Perangkat sekitar ditolak. Grup keluarga butuh Bluetooth.');
    nb.onPeerFound(({ peerId, name }) => {
      const s = getFamily();
      const p = parse(name);
      if (!p || peers.has(peerId)) return;
      // joiner dials lobbies; members dial each other once (lower nodeId dials) so links never double up
      if ((s.joining && p.lobby) || (s.group && s.nodeId < p.node)) nb!.requestConnection(peerId).catch(() => {});
    });
    nb.onInvitationReceived(({ peerId, name }) => (parse(name) ? nb!.acceptConnection(peerId) : nb!.rejectConnection(peerId)).catch(() => {}));
    nb.onConnected(({ peerId, name }) => onConnected(peerId, name));
    nb.onDisconnected(({ peerId }) => {
      peers.delete(peerId);
      sentTo.delete(peerId);
      setMesh(peers.size, getFamily().meshError);
    });
    nb.onTextReceived(({ peerId, text }) => onText(peerId, text));
    subscribeFamily(() => void readvertise());
    await readvertise();
  })();
  return started;
}
