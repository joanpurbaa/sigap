// ponytail: DEV mock signer. Stands in for the BPBD admin signer (A-03) until the admin web exists.
// Private key lives in .keys/ (gitignored), is generated on first run, and never ships in the app.
// Writes: src/data/bundled-package.ts (full package #413 shipped with the app, still verified at runtime), src/data/trusted-key.ts (public key only),
//         assets/data/qr-414.png + qr-forged.png (scan demo; print or show on another screen).
// Run: node scripts/sign-mock-packages.mjs
import { ed25519 } from '@noble/curves/ed25519.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import QRCode from 'qrcode';

const root = new URL('../', import.meta.url);
const at = (p) => new URL(p, root);
mkdirSync(at('.keys'), { recursive: true });
mkdirSync(at('assets/data'), { recursive: true });

const keyFile = at('.keys/bpbd-dev.key');
if (!existsSync(keyFile)) writeFileSync(keyFile, Buffer.from(ed25519.utils.randomSecretKey()).toString('hex'), { mode: 0o600 });
const secret = Uint8Array.from(Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex'));
const pub = ed25519.getPublicKey(secret);

const b64u = (b) => Buffer.from(b).toString('base64url');
// ASCII-only JSON (\uXXXX escapes): the app decodes bytes to a string without a UTF-8 decoder, and SMS stays GSM-7 safe.
const ascii = (o) => JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const seal = (pkg) => {
  const payload = Buffer.from(ascii(pkg));
  return `SIGAP1.${b64u(payload)}.${b64u(ed25519.sign(payload, secret))}`;
};

// ---- geography: demo user stands in Kel. Besusu Barat; distances on screens are computed from here
const USER = [119.8708, -0.8975];
const dest = ([lng, lat], bearing, m) => {
  const r = (bearing * Math.PI) / 180, dLat = (m * Math.cos(r)) / 111320, dLng = (m * Math.sin(r)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return [+(lng + dLng).toFixed(6), +(lat + dLat).toFixed(6)];
};
const T413 = '2026-12-16T10:38:00+08:00';
const pt = (id, cat, name, short, addr, bearing, m, extra = {}) =>
  ({ id, cat, name, short, addr, lngLat: dest(USER, bearing, m), status: 'tersedia', updatedAt: T413, ...extra });

// Canonical points (docs/CONTEXT.md §12, frames 01/02/07/09)
const points = [
  pt('p-vatulemo', 'pengungsian', 'Posko Pengungsian Lapangan Vatulemo', 'Lap. Vatulemo', 'Jl. Moh. Hatta', 45, 450,
    { cap: [120, 300], hours: 'Buka 24 jam · 3 petugas jaga', services: 'Air bersih, dapur umum, toilet', note: 'Prioritas lansia, ibu hamil, dan anak.', phone: '0451421234' }),
  pt('p-masjid-agung', 'air', 'Dapur Umum Masjid Agung Darussalam', 'Dapur Masjid Agung', 'Jl. Sultan Hasanuddin', 0, 700,
    { hours: 'Makan 07.00, 12.00, 18.00', services: 'Nasi bungkus, air minum', note: 'Bawa wadah sendiri bila ada.' }),
  pt('p-undata', 'medis', 'Tenda Medis RSUD Undata', 'Medis Undata', 'Jl. R.E. Martadinata', 180, 1200,
    { status: 'terbatas', hours: 'Buka 24 jam', services: 'Luka ringan, obat, rujukan', note: 'Antre di tenda depan IGD.', phone: '0451421270' }),
  pt('p-besusu', 'cas', 'Genset Kantor Lurah Besusu Barat', 'Genset Besusu', 'Jl. Sam Ratulangi', 270, 1400,
    { statusLabel: 'Buka s.d. 22.00', hours: '08.00–22.00', services: 'Cas HP, 20 colokan', note: 'Maksimal 1 jam per orang.' }),
  pt('p-siranindi', 'pengungsian', 'Pengungsian GOR Siranindi', 'GOR Siranindi', 'Jl. Kartini', 120, 1800,
    { status: 'penuh', cap: [400, 400], hours: 'Buka 24 jam', services: 'Tenda, dapur umum', note: 'Penuh. Arahkan ke Lap. Vatulemo.' }),
  pt('p-toilet-gor', 'toilet', 'Toilet Umum Taman GOR', 'Toilet Taman GOR', 'Jl. Kartini', 150, 900,
    { hours: '05.00–22.00', services: '6 bilik, air bersih' }),
  pt('z-palu4', 'bahaya', 'Zona Bahaya Jembatan Palu IV', 'Jembatan Palu IV', 'Teluk Palu', 315, 2100,
    { status: 'penuh', radius: 200, note: 'Struktur retak. Jauhi radius 200 m, rute memutar.' }),
];
// Remaining official points (48 total): deterministic spread over Palu kelurahan
const KEL = ['Lolu Utara', 'Lolu Selatan', 'Talise', 'Birobuli Utara', 'Tatura Selatan', 'Kamonji', 'Ujuna', 'Baru', 'Lere', 'Balaroa',
  'Duyu', 'Tipo', 'Kabonena', 'Silae', 'Petobo', 'Kawatuna', 'Layana', 'Tondo', 'Mamboro', 'Nunu', 'Tavanjuka', 'Palupi', 'Pengawu',
  'Kayumalue', 'Panau', 'Lasoani', 'Poboya', 'Valangguni', 'Donggala Kodi', 'Siranindi', 'Besusu Tengah', 'Besusu Timur', 'Tanamodindi',
  'Birobuli Selatan', 'Tatura Utara', 'Boyaoge', 'Nunu Selatan', 'Talise Barat', 'Lolu Tengah', 'Kabonena Atas', 'Ujuna Timur'];
const MIX = [['pengungsian', 'Posko Pengungsian'], ['air', 'Dapur Umum'], ['medis', 'Pos Kesehatan'], ['toilet', 'Toilet Umum'], ['cas', 'Titik Cas'],
  ['pengungsian', 'Tenda Pengungsian'], ['air', 'Titik Air Bersih']];
let seed = 413; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
KEL.forEach((k, i) => {
  const [cat, kind] = MIX[i % MIX.length];
  const status = rnd() < 0.15 ? 'terbatas' : rnd() < 0.08 ? 'penuh' : 'tersedia';
  points.push(pt(`p-${i}`, cat, `${kind} ${k}`, k, `Kel. ${k}`, Math.round(rnd() * 360), Math.round(900 + rnd() * 4500),
    { status, ...(cat === 'pengungsian' ? { cap: [Math.round(40 + rnd() * 150), 200] } : {}), hours: 'Buka 24 jam' }));
});
if (points.length !== 48) throw new Error(`expected 48 points, got ${points.length}`);

const announcements = [
  { id: 'a-3', level: 'darurat', at: T413, until: '2026-12-17T18:00:00+08:00', text: 'Waspada gempa susulan. Jauhi bangunan retak, tetap di area terbuka.', short: 'Waspada gempa susulan. Jauhi bangunan retak.' },
  { id: 'a-2', level: 'peringatan', at: '2026-12-16T06:10:00+08:00', text: 'Air PDAM belum layak minum. Ambil air di titik resmi.', short: 'Air PDAM belum layak minum.' },
  { id: 'a-1', level: 'info', at: '2026-12-15T21:00:00+08:00', text: 'Posko utama BPBD dibuka di Lapangan Vatulemo.', short: 'Posko utama dibuka di Vatulemo.' },
];

const pkg413 = { v: 1, id: 413, kind: 'full', issuer: 'BPBD Kota Palu', issuedAt: T413, points, announcements };
writeFileSync(at('src/data/bundled-package.ts'), `// Generated by scripts/sign-mock-packages.mjs. Signed package #413; verified at runtime like any other.\nexport const BUNDLED_PACKAGE = '${seal(pkg413)}';\n`);

// #414 = delta: +2 baru, 1 diubah, 1 zona bahaya (CONTEXT §12, frame 05)
const T414 = '2026-12-16T10:42:00+08:00';
const vat = points[0];
const pkg414 = {
  v: 1, id: 414, kind: 'delta', base: 413, issuer: 'BPBD Kota Palu', issuedAt: T414, announcements: [],
  points: [
    pt('p-merdeka', 'air', 'Dapur Umum Lapangan Merdeka', 'Dapur Lap. Merdeka', 'Jl. Merdeka', 20, 1100, { updatedAt: T414, hours: 'Makan 12.00', note: 'Makan siang 12.00. Bawa wadah sendiri.', change: 'baru' }),
    pt('p-talise-cas', 'cas', 'Titik Cas Posko Talise', 'Cas Talise', 'Jl. Hang Tuah', 80, 1600, { updatedAt: T414, hours: '08.00–20.00', change: 'baru' }),
    { ...vat, status: 'terbatas', cap: [268, 300], updatedAt: T414, change: 'diubah' },
    pt('z-diponegoro', 'bahaya', 'Zona Bahaya Jl. Diponegoro', 'Retakan Diponegoro', 'Jl. Diponegoro', 250, 1900, { status: 'penuh', radius: 150, updatedAt: T414, note: 'Jalan amblas. Lewat Jl. Gajah Mada.', change: 'baru' }),
  ],
};
const qr414 = seal(pkg414);
// forged = valid-looking package, signature from a key BPBD never issued
const forged = (() => { const k = ed25519.utils.randomSecretKey(); const p = Buffer.from(ascii({ ...pkg414, id: 999 }));
  return `SIGAP1.${b64u(p)}.${b64u(ed25519.sign(p, k))}`; })();
await QRCode.toFile(at('assets/data/qr-414.png').pathname, qr414, { errorCorrectionLevel: 'L', margin: 2, width: 720 });
await QRCode.toFile(at('assets/data/qr-forged.png').pathname, forged, { errorCorrectionLevel: 'L', margin: 2, width: 720 });

writeFileSync(at('src/data/trusted-key.ts'),
  `// Generated by scripts/sign-mock-packages.mjs. Public key only: safe to commit.\n` +
  `// ponytail: DEV key. Replace with the real BPBD Kota Palu public key before release.\n` +
  `export const BPBD_PUBLIC_KEY_HEX = '${Buffer.from(pub).toString('hex')}';\n`);
console.log(`#413: ${points.length} titik, ${seal(pkg413).length} B | #414 QR: ${qr414.length} B | key ${Buffer.from(pub).toString('hex').slice(0, 8)}…`);
