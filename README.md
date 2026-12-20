<div align="center">

<img src="assets/images/icon.png" width="96" alt="Logo Sigap" />

# Sigap

**Info resmi, tanpa sinyal, tanpa hoaks.**

Peta darurat offline untuk warga terdampak gempa. Titik bantuan resmi BPBD sampai ke HP lewat Mesh Bluetooth, SMS 2G, atau QR posko, ditandatangani Ed25519 dan diverifikasi di HP tanpa internet.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![Android](https://img.shields.io/badge/Android-dev%20build-3DDC84?logo=android&logoColor=white)
![Ed25519](https://img.shields.io/badge/signature-Ed25519-386641)
![Offline-first](https://img.shields.io/badge/offline-first-386641)

<img src="docs/screens/hero.png" alt="Layar Peta, Navigasi, Posko, dan Sync" />

</div>

## Fitur

| | Fitur | Cara kerja |
|---|---|---|
| 🗺️ | **Peta offline** | Saat pertama dibuka, peta 15 km sekitar rumah diunduh dari arsip Protomaps (PMTiles). Kalau BMKG melaporkan gempa M5+ yang zona rusaknya mencapai rumah, zona rusaknya ikut diunduh. Ukuran APK tidak bertambah karena tile tidak dibundel. |
| 🧭 | **Rute jalan kaki offline** | Graf jalan dibangun dari tile yang sudah tersimpan. Rute memutari zona bahaya (jembatan retak, gedung rusak). |
| ⛺ | **Posko terdekat** | Pengungsian, air & dapur, medis, toilet, titik cas, lengkap dengan status kapasitas. |
| 🔏 | **Data terverifikasi** | Paket BPBD baru tampil di layar setelah tanda tangan Ed25519 lolos. Paket palsu ditolak. |
| 📡 | **3 jalur update** | Mesh Bluetooth antar-HP, SMS resmi (GSM-7), dan scan QR di posko. |
| 👨‍👩‍👧 | **Grup Keluarga** | Grup P2P lewat OTP 6 digit. Pesan terenkripsi dan bisa dititipkan ke HP lain (*blind relay*). Terpisah total dari data resmi. |
| 🔋 | **Mode Hemat** | Layar hitam tanpa render peta. GPS hanya menyala saat diminta. |
| 🆘 | **Darurat** | Arahan resmi terbaru, kontak 112/115/119, dan bagikan paket resmi ke tetangga. |

## Tampilan

| Peta | Navigasi | Posko | Keluarga | Sync | Darurat |
|---|---|---|---|---|---|
| <img src="docs/screens/peta.png" width="140" /> | <img src="docs/screens/nav.png" width="140" /> | <img src="docs/screens/posko.png" width="140" /> | <img src="docs/screens/keluarga.png" width="140" /> | <img src="docs/screens/sync.png" width="140" /> | <img src="docs/screens/darurat.png" width="140" /> |

## Menjalankan

Butuh Node ≥ 22.18, Android SDK, dan emulator atau HP Android. Expo Go **tidak bisa** dipakai karena ada modul native (MapLibre, Nearby Connections).

```bash
npm install
npx expo run:android      # build + install dev client (pertama kali / setelah ubah native)
npx expo start --dev-client
```

## Cek

```bash
npm run typecheck
npm run lint
node scripts/region-check.ts          # unduh/resume peta + rute offline (butuh internet, ±15 dtk)
node scripts/check-family-crypto.ts   # kripto Grup Keluarga
```

## Struktur

```
src/app/        layar (Expo Router): (tabs), navigasi, posko, keluarga, scan, onboarding, hemat
src/features/   logika: verifikasi, peta & region, rute, lokasi, kripto & mesh keluarga
src/data/       storage (sigap-state.json) + paket bawaan
src/constants/  theme.ts (satu-satunya sumber token warna, font, jarak)
scripts/        style peta, tile web, mock signer, self-check
```

## Keamanan

- Kunci privat Ed25519 tidak pernah keluar dari perangkat penandatangan. App hanya menyimpan kunci publik (`src/data/trusted-key.ts`).
- `scripts/sign-mock-packages.mjs` adalah **signer dev**. Kuncinya ada di `.keys/` (gitignored) dan tidak ikut di-ship.
- Pesan Grup Keluarga tidak bisa mengubah pin peta atau arahan resmi BPBD.

## Dokumen

[PRD](../docs/PRD.md) · [Arsitektur](../docs/ARCHITECTURE.md) · [Design System](../docs/DESIGN_SYSTEM.md) · [Status & log](../docs/CONTEXT.md) · Dashboard admin: [`sigap-web/`](../sigap-web)
