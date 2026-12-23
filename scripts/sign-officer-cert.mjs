// ponytail: DEV stand-in for the admin web (A6b–d) until it has a real signer. Signs an officer certificate with .keys/bpbd-dev.key.
// Run: node scripts/sign-officer-cert.mjs <SIGAPK1.…> [--post b-tegallega] [--post-name "Taman Tegallega"] [--name "Petugas Andi"] [--hours 168, 168 = 7 hari]
// The SIGAPK1 text is logged by Metro when the phone opens "Aktifkan mode petugas" (dev builds only).
// Output: .keys/officer-cert.png (gitignored). Compare the printed code with the phone, then scan the PNG from the screen.
import { ed25519 } from '@noble/curves/ed25519.js';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import QRCode from 'qrcode';

import { fingerprint, openCert, parseKeyQr, sealCert } from '../src/features/officer-wire.ts';

const { values: o, positionals: [key = ''] } = parseArgs({ allowPositionals: true, options: {
  post: { type: 'string', default: 'b-tegallega' }, 'post-name': { type: 'string', default: 'Taman Tegallega' },
  name: { type: 'string', default: 'Petugas Andi' }, hours: { type: 'string', default: '168' } } });
const pub = parseKeyQr(key);
if (!pub) throw new Error('Argumen pertama harus kode SIGAPK1.… dari HP petugas');

const root = new URL('../', import.meta.url);
const secret = Uint8Array.from(Buffer.from(readFileSync(new URL('.keys/bpbd-dev.key', root), 'utf8').trim(), 'hex'));
const now = Date.now();
const raw = sealCert({ v: 1, pub, name: o.name, post: { id: o.post, name: o['post-name'] }, iat: now, exp: now + Number(o.hours) * 3600_000, iss: 'BPBD Kota Bandung' }, secret);
const check = openCert(raw, [ed25519.getPublicKey(secret)], now);
if (!check.ok) throw new Error(`Sertifikat tidak valid: ${check.reason}`);

const out = new URL('.keys/officer-cert.png', root).pathname;
await QRCode.toFile(out, raw, { errorCorrectionLevel: 'M', margin: 2, width: 720 });
console.log(`Kode HP  ${fingerprint(pub)}\nPetugas  ${o.name} · ${o['post-name']} (${o.post})\nBerlaku  ${o.hours} jam\nQR       ${out}\n${raw}`);
