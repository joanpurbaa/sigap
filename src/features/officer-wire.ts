// Officer (petugas) wire formats: pure crypto, no RN imports (scripts/check-officer-wire.ts runs it in Node).
//   SIGAPK1.<pub>                                   phone key, shown to the admin (frame 14)
//   SIGAPC1.<cert>.<sig BPBD>                       certificate, shown back to the phone (A6d → frame 15)
//   SIGAPU1.<cert>.<sig BPBD>.<update>.<sig phone>  officer update, checked in two layers by every resident phone
// Signatures cover the prefix too, so none of these can be replayed as another type (e.g. as a SIGAP1 package).
import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

import type { LngLat, Point, PointStatus } from '@/data/types';

export type Cert = { v: 1; pub: string; name: string; post: { id: string; name: string }; iat: number; exp: number; iss: string };
type NewPoint = { id: string; cat: Point['cat']; name: string; lngLat: LngLat; status: PointStatus };
export type UpdateBody =
  | { kind: 'status'; id: string; status: PointStatus; filled?: number; note?: string }
  | { kind: 'point'; point: NewPoint };
export type OfficerUpdate = UpdateBody & { v: 1; at: number };
export type VerifiedUpdate = { cert: Cert; update: OfficerUpdate; raw: string };
export type OfficerReject = 'format' | 'signature' | 'early' | 'expired';

export const MAX_NOTE = 120;
export const MAX_NAME = 60;
export const HAZARD_M = 100; // ponytail: fixed radius for an officer's Zona Bahaya; add a field when the form gets one
const SKEW = 5 * 60_000; // clocks of admin laptop / officer / resident phones drift
const CATS: Point['cat'][] = ['pengungsian', 'air', 'medis', 'toilet', 'cas', 'bahaya'];
const STATUSES: PointStatus[] = ['tersedia', 'terbatas', 'penuh'];

const chars = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
export const b64u = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = (s: string) => chars(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')));
/** ASCII-only JSON (\uXXXX escapes), so bytes map 1:1 to chars without a UTF-8 decoder. */
const pack = (o: unknown) => b64u(chars(JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)));
const unpack = (s: string): unknown => JSON.parse(Array.from(unb64u(s), (b) => String.fromCharCode(b)).join(''));

const sign = (msg: string, secret: Uint8Array) => b64u(ed25519.sign(chars(msg), secret));
function signedBy(msg: string, sig: string, pub: Uint8Array) {
  try {
    return ed25519.verify(unb64u(sig), chars(msg), pub);
  } catch {
    return false; // malformed key or signature
  }
}

// ── Phone key ────────────────────────────────────────────────────────────
export const keyQr = (pub: string) => `SIGAPK1.${pub}`;
export function parseKeyQr(raw: string) {
  const m = /^SIGAPK1\.([\w-]{43})$/.exec(raw.trim());
  return m && unb64u(m[1]).length === 32 ? m[1] : null;
}
const print16 = (pub: string) => bytesToHex(sha256(unb64u(pub))).slice(0, 16);
/** "A41C 77D2 5F90 8E09": 64 bits, compared by eye between phone and admin screen. */
export const fingerprint = (pub: string) => print16(pub).toUpperCase().match(/.{4}/g)!.join(' ');
/** Points an officer adds live in their own id namespace, so they can never overwrite an official point. */
export const ownPrefix = (pub: string) => `o-${print16(pub)}-`;

// ── Certificate ──────────────────────────────────────────────────────────
export function sealCert(cert: Cert, bpbdSecret: Uint8Array) {
  const body = `SIGAPC1.${pack(cert)}`;
  return `${body}.${sign(body, bpbdSecret)}`;
}

const text = (x: unknown, max: number): x is string => typeof x === 'string' && x.trim().length > 0 && x.length <= max;
function isCert(c: any): c is Cert {
  return c?.v === 1 && typeof c.pub === 'string' && /^[\w-]{43}$/.test(c.pub) && text(c.name, MAX_NAME) && text(c.iss, MAX_NAME)
    && text(c.post?.id, 64) && text(c.post?.name, MAX_NAME) && Number.isFinite(c.iat) && Number.isFinite(c.exp) && c.iat < c.exp;
}

type CertResult = { ok: true; cert: Cert } | { ok: false; reason: OfficerReject; cert?: Cert };
/** `cert` comes back on 'expired' too: the phone still shows whose key ran out (frame 17). */
export function openCert(raw: string, trusted: Uint8Array[], now: number): CertResult {
  const [tag, body, sig, ...rest] = raw.trim().split('.');
  if (tag !== 'SIGAPC1' || !body || !sig || rest.length) return { ok: false, reason: 'format' };
  if (!trusted.some((k) => signedBy(`SIGAPC1.${body}`, sig, k))) return { ok: false, reason: 'signature' };
  let cert: unknown;
  try {
    cert = unpack(body);
  } catch {
    return { ok: false, reason: 'format' };
  }
  if (!isCert(cert)) return { ok: false, reason: 'format' };
  if (now >= cert.exp) return { ok: false, reason: 'expired', cert };
  if (now < cert.iat - SKEW) return { ok: false, reason: 'early', cert };
  return { ok: true, cert };
}

// ── Officer update ───────────────────────────────────────────────────────
export function sealUpdate(update: OfficerUpdate, certRaw: string, secret: Uint8Array) {
  const [, c, cs] = certRaw.split('.');
  const body = `SIGAPU1.${c}.${cs}.${pack(update)}`;
  return `${body}.${sign(body, secret)}`;
}

/** Signed ≠ sane: an officer may only touch their own posko's status, or add points in their own namespace. */
function isUpdate(u: any, cert: Cert): u is OfficerUpdate {
  if (u?.v !== 1 || !Number.isFinite(u.at)) return false;
  if (u.kind === 'status') {
    return u.id === cert.post.id && STATUSES.includes(u.status)
      && (u.filled === undefined || (Number.isInteger(u.filled) && u.filled >= 0 && u.filled < 100_000))
      && (u.note === undefined || (typeof u.note === 'string' && u.note.length <= MAX_NOTE));
  }
  const p = u.kind === 'point' ? u.point : null;
  return !!p && text(p.id, 64) && p.id.startsWith(ownPrefix(cert.pub)) && CATS.includes(p.cat) && STATUSES.includes(p.status) && text(p.name, MAX_NAME)
    && Array.isArray(p.lngLat) && p.lngLat.length === 2 && p.lngLat.every(Number.isFinite) && Math.abs(p.lngLat[0]) <= 180 && Math.abs(p.lngLat[1]) <= 90;
}

/** `now` = the moment this phone RECEIVED it. An expired key is refused even if the update claims an older time,
 *  because `at` is written by the officer's phone and can be backdated. */
export function openUpdate(raw: string, trusted: Uint8Array[], now: number): { ok: true; value: VerifiedUpdate } | { ok: false; reason: OfficerReject } {
  const parts = raw.trim().split('.');
  if (parts.length !== 5 || parts[0] !== 'SIGAPU1') return { ok: false, reason: 'format' };
  const [tag, c, cs, body, sig] = parts;
  const r = openCert(`SIGAPC1.${c}.${cs}`, trusted, now);
  if (!r.ok) return { ok: false, reason: r.reason };
  if (!signedBy(`${tag}.${c}.${cs}.${body}`, sig, unb64u(r.cert.pub))) return { ok: false, reason: 'signature' };
  let update: unknown;
  try {
    update = unpack(body);
  } catch {
    return { ok: false, reason: 'format' };
  }
  if (!isUpdate(update, r.cert) || update.at < r.cert.iat - SKEW || update.at > now + SKEW) return { ok: false, reason: 'format' };
  return { ok: true, value: { cert: r.cert, update, raw: raw.trim() } };
}

/** Merge one verified update into the official set. Official place, name and capacity total never change here. */
export function applyUpdate(byId: Map<string, Point>, { cert, update: u }: VerifiedUpdate) {
  const id = u.kind === 'status' ? u.id : u.point.id;
  const old = byId.get(id);
  if (old && Date.parse(old.updatedAt) >= u.at) return;
  const mark = { updatedAt: new Date(u.at).toISOString(), by: cert.name };
  if (u.kind === 'status') {
    if (!old) return; // posko not on this phone yet: nothing to update
    byId.set(id, { ...old, ...mark, status: u.status, statusLabel: undefined, note: u.note || undefined,
      cap: old.cap && u.filled !== undefined ? [u.filled, old.cap[1]] : old.cap });
  } else {
    const { cat, name, lngLat, status } = u.point;
    byId.set(id, { id, cat, name, lngLat, status, short: name, addr: `Ditambahkan petugas ${cert.post.name}`, ...mark,
      ...(cat === 'bahaya' ? { radius: HAZARD_M } : {}) });
  }
}
