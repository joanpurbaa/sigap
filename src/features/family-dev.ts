// ponytail: DEV only. Emulators have no Bluetooth, so Nearby never finds a second phone. These run the REAL
// handshake / decrypt path with a fake peer: long-press the OTP card = someone joins; long-press the group
// title = a member's sealed message arrives. Remove once two-phone QA is routine.
import { bytesToHex } from '@noble/hashes/utils.js';
import { getRandomBytes } from 'expo-crypto';

import { getFamily, hostJoin, receive } from '@/data/family';
import { joinProof, seal } from '@/features/family-crypto';

const NAMES = ['Ibu', 'Ayah', 'Dimas'];
const SAMPLES = [
  { kind: 'aman', text: 'Di Posko Lapangan Vatulemo' },
  { kind: 'text', text: 'Ibu di Masjid Raya, aman. Jangan lewat Jembatan Palu IV ya.' },
] as const;

export function devSimulateJoin() {
  const s = getFamily();
  if (!__DEV__ || !s.lobby) return;
  const name = NAMES.find((n) => !s.group?.members.some((m) => m.name === n)) ?? 'Tamu';
  const nonce = bytesToHex(getRandomBytes(8));
  hostJoin(name, `dev${name}`, nonce, joinProof(s.lobby.otp, nonce));
}

export function devSimulateMessage() {
  const g = getFamily().group;
  const from = g?.members.find((m) => m.id !== g.me);
  if (!__DEV__ || !g || !from) return;
  const pick = SAMPLES[g.messages.filter((m) => m.from !== g.me).length % SAMPLES.length];
  const msg = { id: bytesToHex(getRandomBytes(8)), from: from.id, name: from.name, ...pick, at: Date.now() };
  receive(seal(g.key, JSON.stringify(msg), getRandomBytes(24), msg.id, msg.at));
}
