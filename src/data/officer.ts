// Role on this phone: a valid officer certificate = petugas, anything else = warga. No account, no PIN.
// The private key is minted here, stays in SecureStore (Android Keystore) and never leaves this module.
import { ed25519 } from '@noble/curves/ed25519.js';
import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { acceptUpdate, isRevoked, useAppState } from '@/data/store';
import { b64u, type Cert, type OfficerReject, ownPrefix, sealUpdate, unb64u, type UpdateBody } from '@/features/officer-wire';
import { verifyCert, verifyUpdate } from '@/features/verify';

const KEY = 'sigap.officer.key', CERT = 'sigap.officer.cert';
type State = { pub?: string; cert?: Cert };
export type Role = 'warga' | 'petugas' | 'habis' | 'dicabut';

let secret: Uint8Array | undefined;
let certRaw: string | undefined;
let state: State = {};
const listeners = new Set<() => void>();
const set = (next: State) => { state = next; listeners.forEach((l) => l()); };

export function loadOfficer() {
  try {
    const k = SecureStore.getItem(KEY);
    if (!k) return;
    secret = unb64u(k);
    const pub = b64u(ed25519.getPublicKey(secret));
    const raw = SecureStore.getItem(CERT);
    const r = raw ? verifyCert(raw, Date.now()) : undefined;
    const cert = r && (r.ok || r.reason === 'expired' || r.reason === 'early') && r.cert?.pub === pub ? r.cert : undefined;
    certRaw = cert && raw ? raw : undefined;
    set({ pub, cert });
  } catch {} // unreadable keystore = warga; the officer activates again at the posko
}

/** Frame 14: mint the key once. A revoked key is replaced, BPBD will not certify it again. */
export function ensureOfficerKey() {
  if (state.pub && !isRevoked(state.pub)) return;
  const fresh = getRandomBytes(32);
  SecureStore.setItem(KEY, b64u(fresh), { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  secret = fresh;
  certRaw = undefined;
  set({ pub: b64u(ed25519.getPublicKey(fresh)) });
}

export type CertReject = OfficerReject | 'other' | 'revoked';
/** Frame 15 → 16. Only a BPBD certificate for THIS phone's key is stored. */
export function acceptCertificate(raw: string): { ok: true; cert: Cert } | { ok: false; reason: CertReject } {
  const r = verifyCert(raw, Date.now());
  if (!r.ok) return { ok: false, reason: r.reason };
  if (r.cert.pub !== state.pub) return { ok: false, reason: 'other' };
  if (isRevoked(r.cert.pub)) return { ok: false, reason: 'revoked' };
  certRaw = raw.trim();
  SecureStore.setItem(CERT, certRaw);
  set({ ...state, cert: r.cert });
  return { ok: true, cert: r.cert };
}

/** Sign with this phone's key, then pass the same two-layer gate as on a resident's phone. Returns the update time, or null when refused. */
export function submitUpdate(body: UpdateBody): number | null {
  if (!secret || !certRaw) return null;
  const at = Date.now();
  const r = verifyUpdate(sealUpdate({ ...body, v: 1, at }, certRaw, secret), at);
  return r.ok && acceptUpdate(r.value) === 'new' ? at : null;
}
export const newPointId = () => `${ownPrefix(state.pub!)}${Date.now().toString(36)}`;

const subscribe = (l: () => void) => (listeners.add(l), () => { listeners.delete(l); });
export function useOfficer(): State & { role: Role } {
  const s = useSyncExternalStore(subscribe, () => state);
  const { revoked } = useAppState();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000); // notice expiry while the app stays open
    return () => clearInterval(t);
  }, []);
  const role = !s.cert ? 'warga' : revoked.includes(s.cert.pub) ? 'dicabut' : now >= s.cert.exp ? 'habis' : 'petugas';
  return { ...s, role };
}
