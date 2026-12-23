// Ed25519 gate (PRD NFR): every package or officer update, bundled or scanned, passes here before the UI may read it.
// Package wire format: SIGAP1.<base64url ASCII JSON>.<base64url 64-byte signature>. Officer formats: officer-wire.ts
import { ed25519 } from '@noble/curves/ed25519.js';

import { BPBD_PUBLIC_KEY_HEX } from '@/data/trusted-key';
import type { Package, Verified } from '@/data/types';
import { openCert, openUpdate, unb64u } from '@/features/officer-wire';

/** Only the BPBD key is ever trusted: the dummy dev admin is gone. */
const PUB = Uint8Array.from(BPBD_PUBLIC_KEY_HEX.match(/../g)!, (h) => parseInt(h, 16));
const trusted = () => [PUB];

export type VerifyResult = { ok: true; value: Verified } | { ok: false; reason: 'format' | 'signature' };

export function verifyPackage(raw: string): VerifyResult {
  const parts = raw.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'SIGAP1') return { ok: false, reason: 'format' };
  try {
    const payload = unb64u(parts[1]), sig = unb64u(parts[2]);
    if (sig.length !== 64 || !trusted().some((k) => ed25519.verify(sig, payload, k))) return { ok: false, reason: 'signature' };
    // Signed payload is ASCII-only JSON (see scripts/sign-mock-packages.mjs), so a byte→char map is exact.
    const pkg = JSON.parse(Array.from(payload, (b) => String.fromCharCode(b)).join('')) as Package;
    if (pkg.v !== 1 || !Array.isArray(pkg.points) || !Array.isArray(pkg.announcements)) return { ok: false, reason: 'format' };
    return { ok: true, value: { pkg, raw: raw.trim(), bytes: payload.length + 64 } };
  } catch {
    return { ok: false, reason: 'format' }; // bad base64, or another signed BPBD message re-wrapped as a package
  }
}

/** Two layers: BPBD signed the certificate, the certified phone signed the update. `receivedAt` = when this phone got it. */
export const verifyUpdate = (raw: string, receivedAt: number) => openUpdate(raw, trusted(), receivedAt);
export const verifyCert = (raw: string, now: number) => openCert(raw, trusted(), now);
