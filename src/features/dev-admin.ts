// ponytail: DEV stand-in for the admin dashboard (A-03). Until it exists, this "admin" publishes a
// signed package of points around the phone's real GPS, so the user flow works in any city (Bandung, ...).
// Key: generated on the device, stored in documents, never committed/shipped/sent. Trusted ONLY in __DEV__
// builds (see verify.ts); the package still goes through the same Ed25519 gate. Remove when the dashboard ships.
import { ed25519 } from '@noble/curves/ed25519.js';
import { File, Paths } from 'expo-file-system';

import type { Announcement, LngLat, Package, Point } from '@/data/types';

const keyFile = new File(Paths.document, 'dev-admin.key');
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => Uint8Array.from(s.match(/../g)!, (h) => parseInt(h, 16));

let secret: Uint8Array | undefined;
function devSecret() {
  if (secret) return secret;
  if (keyFile.exists) return (secret = unhex(keyFile.textSync().trim()));
  // ponytail: Math.random fallback when the runtime has no crypto.getRandomValues. Fine for a dev-only key; never for BPBD.
  const seed = globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(new Uint8Array(32))
    : Uint8Array.from({ length: 32 }, () => Math.floor(Math.random() * 256));
  keyFile.write(hex(seed));
  return (secret = seed);
}

/** Public key of the on-device dev admin, or null if it never ran. verify.ts trusts it in __DEV__ only. */
export const devAdminPublicKey = () => (__DEV__ && keyFile.exists ? ed25519.getPublicKey(devSecret()) : null);

const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// ASCII-only JSON, same as scripts/sign-mock-packages.mjs: verify.ts maps bytes to chars without a UTF-8 decoder.
const ascii = (o: unknown) => JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

const DIRS = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
function dest([lng, lat]: LngLat, bearing: number, m: number): LngLat {
  const r = (bearing * Math.PI) / 180;
  const dLat = (m * Math.cos(r)) / 111320;
  const dLng = (m * Math.sin(r)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return [+(lng + dLng).toFixed(6), +(lat + dLat).toFixed(6)];
}

export const DEV_ISSUER = 'Admin dummy (dev) v2'; // bump to republish when the dummy set changes
const sign = (pkg: Package) => {
  const payload = Uint8Array.from(ascii(pkg), (c) => c.charCodeAt(0));
  return `SIGAP1.${b64u(payload)}.${b64u(ed25519.sign(payload, devSecret()))}`;
};

/** Two signed packages (wire format SIGAP1.…) around `at`: full #id, then delta #id+1 (Baru/Diubah markers). */
export function signDevPackages(at: LngLat, id: number): [string, string] {
  const t = (minAgo: number) => new Date(Date.now() - minAgo * 60_000).toISOString();
  const pt = (pid: string, cat: Point['cat'], name: string, short: string, bearing: number, m: number, extra: Partial<Point> = {}): Point => ({
    id: pid, cat, name, short, lngLat: dest(at, bearing, m), status: 'tersedia', updatedAt: t(40),
    addr: `±${m} m arah ${DIRS[Math.round(bearing / 45) % 8]} dari lokasi awalmu`, ...extra,
  });
  const tenda = pt('d-tenda', 'pengungsian', 'Tenda Penampungan Lapangan Warga', 'Tenda Lapangan', 45, 300,
    { cap: [60, 200], hours: 'Buka 24 jam · 3 petugas jaga', services: 'Air bersih, dapur umum, toilet', note: 'Prioritas lansia, ibu hamil, dan anak.', phone: '081200000101' });
  const points: Point[] = [
    tenda,
    pt('d-sekolah', 'pengungsian', 'Pengungsian Aula Sekolah Dasar', 'Aula SD', 210, 850,
      { status: 'terbatas', cap: [170, 200], hours: 'Buka 24 jam · 2 petugas jaga', services: 'Tikar, selimut, air minum', note: 'Hampir penuh. Bawa alas tidur sendiri.', phone: '081200000102' }),
    pt('d-gor', 'pengungsian', 'Pengungsian Gedung Olahraga', 'GOR', 120, 1500,
      { status: 'penuh', cap: [300, 300], hours: 'Buka 24 jam', services: 'Tempat tidur lipat, dapur umum', note: 'Penuh. Arahkan ke Tenda Lapangan.', phone: '081200000103' }),
    pt('d-dapur', 'air', 'Dapur Umum Masjid', 'Dapur Umum', 0, 650,
      { hours: 'Makan 07.00, 12.00, 18.00', services: 'Nasi bungkus, air minum', note: 'Bawa wadah sendiri. Antre per keluarga.', phone: '081200000201' }),
    pt('d-air', 'air', 'Tandon Air Bersih PMI', 'Air Bersih', 300, 500,
      { status: 'terbatas', statusLabel: 'Sisa ±40%', hours: '06.00-18.00', services: 'Air bersih 20 L per keluarga', note: 'Air PDAM belum layak minum. Ambil di sini.' }),
    pt('d-medis', 'medis', 'Pos Medis Puskesmas', 'Pos Medis', 180, 900,
      { status: 'terbatas', hours: 'Buka 24 jam', services: 'Luka ringan, obat, rujukan', note: 'Antre di tenda depan. Kasus berat didahulukan.', phone: '081200000301' }),
    pt('d-ambulans', 'medis', 'Posko Ambulans PMI', 'Ambulans PMI', 90, 1300,
      { hours: 'Siaga 24 jam', services: '2 ambulans, P3K, evakuasi', note: 'Telepon dulu bila butuh jemput.', phone: '081200000302' }),
    pt('d-toilet', 'toilet', 'Toilet Umum Taman', 'Toilet Taman', 150, 700,
      { hours: '05.00-22.00', services: '6 bilik, air bersih', note: 'Pisah pria dan wanita.' }),
    pt('d-toilet2', 'toilet', 'Toilet Portabel Tenda Lapangan', 'Toilet Portabel', 60, 380,
      { hours: 'Buka 24 jam', services: '4 bilik portabel', note: 'Dibersihkan tiap 3 jam.' }),
    pt('d-cas', 'cas', 'Genset Kantor Kelurahan', 'Titik Cas', 270, 1100,
      { statusLabel: 'Buka s.d. 22.00', hours: '08.00-22.00', services: 'Cas HP, 20 colokan', note: 'Maksimal 1 jam per orang.', phone: '081200000401' }),
    pt('d-bahaya', 'bahaya', 'Zona Bahaya Jembatan Retak', 'Jembatan Retak', 315, 600,
      { status: 'penuh', radius: 150, hours: 'Ditutup sampai pemeriksaan selesai', note: 'Struktur jembatan retak. Jauhi radius 150 m, cari jalan lain.' }),
    pt('d-longsor', 'bahaya', 'Zona Bahaya Tebing Longsor', 'Rawan Longsor', 240, 1000,
      { status: 'penuh', radius: 200, hours: 'Rawan saat hujan', note: 'Tanah bergerak. Jangan mendekat atau parkir di bawah tebing.' }),
  ];
  const ann: Announcement[] = [
    { id: 'd-a1', level: 'darurat', at: t(9), text: 'Bencana di wilayahmu. Jauhi bangunan retak, tetap di area terbuka.', short: 'Jauhi bangunan retak, tetap di area terbuka.' },
    { id: 'd-a2', level: 'peringatan', at: t(70), text: 'Air PDAM belum layak minum. Ambil air di titik air bersih resmi.', short: 'Air PDAM belum layak minum.' },
    { id: 'd-a3', level: 'info', at: t(180), text: 'Tenda penampungan resmi dibuka. Lihat titik di peta.', short: 'Tenda penampungan resmi dibuka.' },
  ];
  const full: Package = { v: 1, id, kind: 'full', issuer: DEV_ISSUER, issuedAt: t(40), points, announcements: ann.slice(1) };
  const delta: Package = { v: 1, id: id + 1, kind: 'delta', base: id, issuer: DEV_ISSUER, issuedAt: t(9), announcements: ann.slice(0, 1), points: [
    { ...tenda, cap: [92, 200], updatedAt: t(9), change: 'diubah' },
    pt('d-cas2', 'cas', 'Titik Cas Masjid Raya', 'Cas Masjid', 20, 900, { updatedAt: t(9), hours: '08.00-20.00', services: 'Cas HP, 10 colokan', note: 'Baru dibuka. Bawa kabel sendiri.', change: 'baru' }),
    pt('d-gedung', 'bahaya', 'Zona Bahaya Gedung Retak', 'Gedung Retak', 100, 450, { updatedAt: t(9), status: 'penuh', radius: 100, hours: 'Ditutup', note: 'Dinding retak, bisa runtuh saat gempa susulan.', change: 'baru' }),
  ] };
  return [sign(full), sign(delta)];
}
