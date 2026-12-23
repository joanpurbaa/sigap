import type { CategoryKey } from '@/constants/theme';

export type LngLat = [lng: number, lat: number];
export type PointStatus = 'tersedia' | 'terbatas' | 'penuh';

/** One official point as signed by BPBD (shape written by scripts/sign-mock-packages.mjs). */
export type Point = {
  id: string;
  cat: CategoryKey;
  name: string;
  short: string; // map label
  addr: string;
  lngLat: LngLat;
  status: PointStatus;
  statusLabel?: string; // overrides the badge text, e.g. "Buka s.d. 22.00"
  updatedAt: string;
  cap?: [filled: number, total: number];
  hours?: string;
  services?: string;
  note?: string;
  phone?: string;
  radius?: number; // bahaya only, metres
  change?: 'baru' | 'diubah'; // set on delta packages
  by?: string; // set locally by applyUpdate: officer whose certified key signed the latest change
};

export type Announcement = {
  id: string;
  level: 'darurat' | 'peringatan' | 'info';
  at: string;
  until?: string;
  text: string;
  short: string;
};

export type Package = {
  v: 1;
  id: number;
  kind: 'full' | 'delta';
  base?: number;
  issuer: string;
  issuedAt: string;
  points: Point[];
  announcements: Announcement[];
  revoked?: string[]; // officer public keys (base64url) BPBD no longer trusts
};

/** A package that passed Ed25519 verification. Only this type may reach the UI. */
export type Verified = { pkg: Package; raw: string; bytes: number };
