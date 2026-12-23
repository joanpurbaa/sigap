// Self-check for src/features/officer-wire.ts. Run: node scripts/check-officer-wire.ts
import assert from 'node:assert/strict';
import { ed25519 } from '@noble/curves/ed25519.js';

import { applyUpdate, b64u, type Cert, fingerprint, keyQr, openCert, openUpdate, ownPrefix, parseKeyQr, sealCert, sealUpdate, type OfficerUpdate } from '../src/features/officer-wire.ts';

const H = 3600_000, now = Date.UTC(2026, 11, 16, 2);
const mk = () => { const secret = ed25519.utils.randomSecretKey(); return { secret, pub: ed25519.getPublicKey(secret) }; };
const bpbd = mk(), andi = mk(), thief = mk();
const pub = b64u(andi.pub);
const cert: Cert = { v: 1, pub, name: 'Petugas Andi', post: { id: 'b-tegallega', name: 'Taman Tegallega' }, iat: now, exp: now + 48 * H, iss: 'BPBD Kota Bandung' };
const raw = sealCert(cert, bpbd.secret);
const trusted = [bpbd.pub];
const why = (r: { ok: boolean; reason?: string }) => (r.ok ? 'ok' : r.reason);

assert.equal(parseKeyQr(keyQr(pub)), pub);
assert.equal(parseKeyQr(raw), null);
assert.match(fingerprint(pub), /^([0-9A-F]{4} ){3}[0-9A-F]{4}$/);

// certificate
assert.equal(why(openCert(raw, trusted, now)), 'ok');
assert.equal(why(openCert(sealCert(cert, thief.secret), trusted, now)), 'signature');
assert.equal(why(openCert(raw, trusted, now + 48 * H)), 'expired');
assert.equal(why(openCert(raw, trusted, now - H)), 'early');
assert.equal(why(openCert('SIGAP1.a.b', trusted, now)), 'format');

// update: two layers
const status: OfficerUpdate = { v: 1, at: now + H, kind: 'status', id: 'b-tegallega', status: 'terbatas', filled: 268, note: 'Air habis – tangki 16.00' };
const seal = (u: OfficerUpdate, secret = andi.secret, c = raw) => sealUpdate(u, c, secret);
const open = (s: string, at = now + H) => openUpdate(s, trusted, at);
const good = open(seal(status));
assert.ok(good.ok && good.value.update.kind === 'status' && good.value.update.note === 'Air habis – tangki 16.00');
assert.equal(why(open(seal(status, thief.secret))), 'signature', 'copied certificate without the phone key');
assert.equal(why(open(seal(status, thief.secret, sealCert({ ...cert, pub: b64u(thief.pub) }, thief.secret)))), 'signature', 'self-signed certificate');
assert.equal(why(open(seal({ ...status, id: 'p-undata' }))), 'format', 'someone else\'s posko');
assert.equal(why(open(seal(status), now + 49 * H)), 'expired', 'backdated update after the key ran out');
assert.equal(why(open(seal({ ...status, at: now + 9 * H }))), 'format', 'future time');
const p = { id: `${ownPrefix(pub)}1`, cat: 'air' as const, name: 'Dapur Umum', lngLat: [107.6098, -6.9147] as [number, number], status: 'tersedia' as const };
const add = (x: object) => seal({ v: 1, at: now + H, kind: 'point', point: { ...p, ...x } });
assert.equal(why(open(add({}))), 'ok');
assert.equal(why(open(add({ id: 'p-undata' }))), 'format', 'cannot overwrite an official point');
assert.equal(why(open(add({ lngLat: [500, 0] }))), 'format');
assert.equal(why(open(add({ cat: 'x' }))), 'format');

// domain separation: raw payload signature (SIGAP1) never validates for a certificate wrapper
const [, body, sig] = raw.split('.');
assert.ok(!ed25519.verify(Buffer.from(sig, 'base64url'), Buffer.from(body, 'base64url'), bpbd.pub));

// merge
const byId = new Map([['b-tegallega', { id: 'b-tegallega', cat: 'pengungsian' as const, name: 'Posko', short: 'Posko', addr: 'Jl', lngLat: [1, 2] as [number, number],
  status: 'tersedia' as const, updatedAt: new Date(now).toISOString(), cap: [120, 300] as [number, number] }]]) as Map<string, any>;
applyUpdate(byId, good.value);
assert.deepEqual([byId.get('b-tegallega').status, byId.get('b-tegallega').cap, byId.get('b-tegallega').lngLat, byId.get('b-tegallega').by], ['terbatas', [268, 300], [1, 2], 'Petugas Andi']);
const older = open(seal({ ...status, at: now + 60_000, status: 'penuh' }));
assert.ok(older.ok); applyUpdate(byId, older.value);
assert.equal(byId.get('b-tegallega').status, 'terbatas', 'older update never wins');
console.log(`officer-wire OK · cert ${raw.length} B · status QR ${seal(status).length} B · point QR ${add({}).length} B`);
