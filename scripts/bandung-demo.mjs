// DUMMY data for Kota Bandung: real places (coordinates from OpenStreetMap/Nominatim), invented status and capacity.
// Launch: `node scripts/sign-mock-packages.mjs --empty` ships no points at all, BPBD adds the real ones from the admin web.
const p = (id, cat, name, short, addr, lng, lat, extra = {}) => ({ id, cat, name, short, addr, lngLat: [lng, lat], status: 'tersedia', ...extra });
const DAY = 'Buka 24 jam';

export const POINTS = [
  p('b-tegallega', 'pengungsian', 'Posko Pengungsian Taman Tegallega', 'Tegallega', 'Jl. Otto Iskandardinata', 107.60483, -6.93483,
    { cap: [120, 300], hours: DAY, services: 'Air bersih, dapur umum, toilet', note: 'Prioritas lansia, ibu hamil, dan anak.' }),
  p('b-gasibu', 'pengungsian', 'Posko Pengungsian Lapangan Gasibu', 'Gasibu', 'Jl. Diponegoro', 107.62015, -6.90133,
    { cap: [140, 400], hours: DAY, services: 'Tenda, air bersih, toilet' }),
  p('b-saparua', 'pengungsian', 'Pengungsian GOR Saparua', 'GOR Saparua', 'Jl. Saparua', 107.61622, -6.90865,
    { status: 'terbatas', cap: [230, 250], hours: DAY, services: 'Tikar, selimut, air minum', note: 'Hampir penuh. Bawa alas tidur sendiri.' }),
  p('b-lodaya', 'pengungsian', 'Pengungsian GOR Lodaya', 'GOR Lodaya', 'Jl. K.H. Ahmad Dahlan', 107.62036, -6.93166,
    { status: 'penuh', cap: [200, 200], hours: DAY, services: 'Tenda, dapur umum', note: 'Penuh. Arahkan ke Taman Tegallega.' }),
  p('b-arcamanik', 'pengungsian', 'Pengungsian SPOrT Jabar Arcamanik', 'Arcamanik', 'Jl. Pacuan Kuda', 107.67507, -6.91102, { cap: [90, 500], hours: DAY }),
  p('b-gbla', 'pengungsian', 'Pengungsian Stadion GBLA', 'GBLA', 'Gedebage', 107.71205, -6.95756, { cap: [60, 800], hours: DAY }),
  p('b-jabbar', 'air', 'Dapur Umum Masjid Al Jabbar', 'Al Jabbar', 'Cimincrang, Gedebage', 107.7035, -6.94809, { hours: 'Makan 07.00, 12.00, 18.00' }),
  p('b-alun', 'air', 'Dapur Umum Alun-alun Bandung', 'Alun-alun', 'Jl. Asia Afrika', 107.60715, -6.92129,
    { hours: 'Makan 07.00, 12.00, 18.00', services: 'Nasi bungkus, air minum', note: 'Bawa wadah sendiri bila ada.' }),
  p('b-salman', 'air', 'Dapur Umum Masjid Salman ITB', 'Masjid Salman', 'Jl. Ganesha', 107.6112, -6.89369, { hours: 'Makan 07.00, 12.00, 18.00' }),
  p('b-pusdai', 'air', 'Titik Air Bersih Pusdai', 'Pusdai', 'Jl. Pusdai', 107.62565, -6.90016,
    { status: 'terbatas', statusLabel: 'Sisa ±40%', hours: '06.00-18.00', note: 'Air bersih 20 L per keluarga.' }),
  p('b-rshs', 'medis', 'Tenda Medis RS Hasan Sadikin', 'RSHS', 'Jl. Pasteur', 107.59838, -6.89798,
    { hours: DAY, services: 'Luka ringan, obat, rujukan', note: 'Antre di tenda depan IGD.' }),
  p('b-kiwari', 'medis', 'Tenda Medis RSUD Bandung Kiwari', 'RSUD Kiwari', 'Jl. K.H. Wahid Hasyim', 107.59136, -6.94314, { hours: DAY }),
  p('b-bungsu', 'medis', 'Pos Medis RS Bungsu', 'RS Bungsu', 'Jl. Veteran', 107.61333, -6.91864, { status: 'terbatas', hours: DAY, note: 'Kasus berat didahulukan.' }),
  p('b-salam', 'medis', 'Pos Kesehatan Puskesmas Salam', 'Puskesmas Salam', 'Jl. Salam', 107.62998, -6.90991, { hours: '07.00-21.00' }),
  p('b-film', 'toilet', 'Toilet Umum Taman Film', 'Taman Film', 'Tamansari', 107.60778, -6.89851, { hours: DAY }),
  p('b-cikapundung', 'toilet', 'Toilet Umum Teras Cikapundung', 'Teras Cikapundung', 'Jl. Siliwangi', 107.6069, -6.88428, { hours: '05.00-22.00' }),
  p('b-maluku', 'toilet', 'Toilet Portabel Taman Maluku', 'Taman Maluku', 'Citarum', 107.61516, -6.90938, { hours: DAY }),
  p('b-balaikota', 'cas', 'Titik Cas Balai Kota Bandung', 'Balai Kota', 'Jl. Aceh', 107.61025, -6.91096,
    { statusLabel: 'Buka s.d. 22.00', hours: '08.00-22.00', services: 'Cas HP, 20 colokan', note: 'Maksimal 1 jam per orang.' }),
  p('b-stasiun', 'cas', 'Titik Cas Stasiun Bandung', 'Stasiun Bandung', 'Jl. Kebon Kawung', 107.60212, -6.91426, { hours: DAY }),
  p('b-kiara', 'cas', 'Titik Cas Stasiun Kiaracondong', 'Kiaracondong', 'Jl. Ibrahim Adjie', 107.64628, -6.92475, { hours: DAY }),
  p('z-pasupati', 'bahaya', 'Zona Bahaya Jembatan Pasupati', 'Jembatan Pasupati', 'Tamansari', 107.60671, -6.89913,
    { status: 'penuh', radius: 150, note: 'Simulasi: struktur diperiksa. Jangan lewat bawah jembatan.' }),
];

/** Delta after the full package: 1 baru, 1 diubah, 1 zona bahaya. Small on purpose, it has to fit one QR. */
export const CHANGES = [
  p('b-ukhuwah', 'cas', 'Titik Cas Masjid Al-Ukhuwwah', 'Al-Ukhuwwah', 'Jl. Wastukancana', 107.60901, -6.91117, { hours: '08.00-20.00', change: 'baru' }),
  { ...POINTS[0], status: 'terbatas', cap: [268, 300], change: 'diubah' },
  p('z-viaduct', 'bahaya', 'Zona Bahaya Viaduct', 'Viaduct', 'Jl. Viaduct', 107.60821, -6.91515, { status: 'penuh', radius: 80, note: 'Simulasi: jalan ditutup.', change: 'baru' }),
];

export const ANNOUNCEMENTS = [
  { id: 'a-3', level: 'darurat', minutesAgo: 5, text: 'Simulasi: waspada gempa susulan. Jauhi bangunan retak, tetap di area terbuka.', short: 'Simulasi: waspada gempa susulan.' },
  { id: 'a-2', level: 'peringatan', minutesAgo: 240, text: 'Simulasi: air PDAM belum layak minum. Ambil air di titik resmi.', short: 'Simulasi: air PDAM belum layak minum.' },
  { id: 'a-1', level: 'info', minutesAgo: 600, text: 'Simulasi: posko utama BPBD dibuka di Taman Tegallega.', short: 'Simulasi: posko utama di Tegallega.' },
];
