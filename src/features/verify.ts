// Ed25519 gate (PRD NFR): every package, bundled or scanned, passes here before the UI may read it.
// Wire format: SIGAP1.<base64url ASCII JSON>.<base64url 64-byte signature>
import { ed25519 } from '@noble/curves/ed25519.js';

import { BPBD_PUBLIC_KEY_HEX } from '@/data/trusted-key';
import type { Package, Verified } from '@/data/types';
import { devAdminPublicKey } from '@/features/dev-admin';

const PUB = Uint8Array.from(BPBD_PUBLIC_KEY_HEX.match(/../g)!, (h) => parseInt(h, 16));

function b64uBytes(s: string) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export type VerifyResult = { ok: true; value: Verified } | { ok: false; reason: 'format' | 'signature' };

export function verifyPackage(raw: string): VerifyResult {
  const parts = raw.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'SIGAP1') return { ok: false, reason: 'format' };
  let payload: Uint8Array, sig: Uint8Array;
  try {
    payload = b64uBytes(parts[1]);
    sig = b64uBytes(parts[2]);
  } catch {
    return { ok: false, reason: 'format' };
  }
  const dev = devAdminPublicKey(); // null in release builds: only the BPBD key is trusted there
  if (sig.length !== 64 || !(ed25519.verify(sig, payload, PUB) || (dev && ed25519.verify(sig, payload, dev)))) return { ok: false, reason: 'signature' };
  // Signed payload is ASCII-only JSON (see scripts/sign-mock-packages.mjs), so a byte→char map is exact.
  const pkg = JSON.parse(Array.from(payload, (b) => String.fromCharCode(b)).join('')) as Package;
  if (pkg.v !== 1) return { ok: false, reason: 'format' };
  return { ok: true, value: { pkg, raw: raw.trim(), bytes: payload.length + 64 } };
}
