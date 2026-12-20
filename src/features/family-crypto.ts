// W-10 Grup Keluarga: pure crypto, no RN imports (scripts/check-family-crypto.ts runs it in Node).
// Random bytes come from the caller (expo-crypto in the app). Trust boundary: nothing here touches
// sigap-state.json / BPBD packages, a family message can never become a map pin or an official notice.
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

export type Envelope = { msgId: string; groupHash: string; sentAt: number; ttl: number; hopCount: number; nonce: string; ciphertext: string };

export const TTL_S = 24 * 3600; // relay copies die after a day
export const MAX_HOPS = 8;
export const MAX_TEXT = 200; // PRD: pesan teks pendek

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const utf8 = (b: Uint8Array) => new TextDecoder().decode(b);

/** 8-hex tag peers advertise; reveals nothing about the key. */
export const groupHash = (keyHex: string) => bytesToHex(sha256(hexToBytes(keyHex))).slice(0, 8);

/** 6 digits from 4 random bytes (bias < 0.03%, fine for a 5-minute spoken code). */
export const otpFrom = (r: Uint8Array) => String(new DataView(r.buffer, r.byteOffset, 4).getUint32(0) % 1_000_000).padStart(6, '0');

function sealRaw(key: Uint8Array, nonce: Uint8Array, plain: string) {
  return b64(xchacha20poly1305(key, nonce).encrypt(utf8ToBytes(plain)));
}
function openRaw(key: Uint8Array, nonce: Uint8Array, ct: string): string | null {
  try {
    return utf8(xchacha20poly1305(key, nonce).decrypt(unb64(ct)));
  } catch {
    return null; // wrong key or tampered: AEAD tag fails
  }
}

/** Group message → envelope. nonce = 24 random bytes, msgId = 8 random bytes. */
export function seal(keyHex: string, plain: string, rand24: Uint8Array, msgId: string, now: number): Envelope {
  return { msgId, groupHash: groupHash(keyHex), sentAt: now, ttl: TTL_S, hopCount: 0, nonce: b64(rand24), ciphertext: sealRaw(hexToBytes(keyHex), rand24, plain) };
}
export const open = (keyHex: string, e: Envelope) => openRaw(hexToBytes(keyHex), unb64(e.nonce), e.ciphertext);
export const expired = (e: Envelope, now: number) => now - e.sentAt > e.ttl * 1000 || e.hopCount >= MAX_HOPS;

// Pairing. ponytail: HMAC challenge over the spoken OTP, not a PAKE. The Nearby link itself is already
// encrypted (UKEY2) and the host locks the lobby after 5 wrong proofs; upgrade to SPAKE2 if codes get reused.
const otpKey = (otp: string, nonce: string) => sha256(utf8ToBytes(`sigap-otp|${otp}|${nonce}`));
export const joinProof = (otp: string, nonce: string) => bytesToHex(hmac(sha256, otpKey(otp, nonce), utf8ToBytes('join')));
export const checkProof = (otp: string, nonce: string, proof: string) => joinProof(otp, nonce) === proof;
export const sealInvite = (otp: string, nonce: string, rand24: Uint8Array, plain: string) => ({ n: b64(rand24), c: sealRaw(otpKey(otp, nonce), rand24, plain) });
export const openInvite = (otp: string, nonce: string, box: { n: string; c: string }) => openRaw(otpKey(otp, nonce), unb64(box.n), box.c);
