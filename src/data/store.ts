// App state: accepted packages → merged points/announcements. Persisted as RAW signed strings and
// re-verified on every launch, so a tampered file on disk can never put data on screen.
import { File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

import { BUNDLED_PACKAGE } from '@/data/bundled-package';
import { DEV_ISSUER, signDevPackages } from '@/features/dev-admin';
import { distanceM } from '@/features/geo';
import { verifyPackage } from '@/features/verify';
import type { Announcement, LngLat, Point, Verified } from './types';

export type Via = 'bawaan' | 'qr' | 'mesh' | 'sms';
type Accepted = Verified & { receivedAt: number; via: Via };
type Persisted = { onboarded: boolean; packages: { raw: string; receivedAt: number; via: Via }[] };

export type AppState = {
  ready: boolean;
  onboarded: boolean;
  accepted: Accepted[];
  points: Point[];
  announcements: Announcement[];
  latest?: Accepted;
};

const file = new File(Paths.document, 'sigap-state.json');
let state: AppState = { ready: false, onboarded: false, accepted: [], points: [], announcements: [] };
const listeners = new Set<() => void>();

function derive(onboarded: boolean, accepted: Accepted[]): AppState {
  const byId = new Map<string, Point>();
  const ann = new Map<string, Announcement>();
  const sorted = [...accepted].sort((a, b) => a.pkg.id - b.pkg.id);
  for (const { pkg } of sorted) {
    // full package replaces the set; delta upserts. Only the newest delta keeps its change marker.
    if (pkg.kind === 'full') byId.clear();
    for (const p of byId.values()) delete p.change;
    for (const p of pkg.points) byId.set(p.id, { ...p });
    for (const a of pkg.announcements) ann.set(a.id, a);
  }
  return {
    ready: true,
    onboarded,
    accepted: sorted,
    points: [...byId.values()],
    announcements: [...ann.values()].sort((a, b) => b.at.localeCompare(a.at)),
    latest: sorted.at(-1),
  };
}

function set(next: AppState) {
  state = next;
  const data: Persisted = { onboarded: next.onboarded, packages: next.accepted.map(({ raw, receivedAt, via }) => ({ raw, receivedAt, via })) };
  file.write(JSON.stringify(data));
  listeners.forEach((l) => l());
}

export function loadState() {
  let saved: Persisted = { onboarded: false, packages: [] };
  try {
    if (file.exists) saved = JSON.parse(file.textSync());
  } catch {} // corrupt file = first run; packages come back via QR/mesh
  const accepted: Accepted[] = [];
  for (const s of saved.packages) {
    const r = verifyPackage(s.raw);
    if (r.ok) accepted.push({ ...r.value, receivedAt: s.receivedAt, via: s.via });
  }
  state = derive(saved.onboarded, accepted);
  listeners.forEach((l) => l());
}

/** Adds a package that ALREADY passed verifyPackage. Same id twice = no-op. */
export function acceptPackage(v: Verified, via: Via) {
  if (state.accepted.some((a) => a.pkg.id === v.pkg.id)) return false;
  set(derive(state.onboarded, [...state.accepted, { ...v, receivedAt: Date.now(), via }]));
  return true;
}

/** Onboarding step 3: the package shipped inside the APK goes through the same Ed25519 gate as a scanned one. */
export function finishOnboarding() {
  const r = verifyPackage(BUNDLED_PACKAGE);
  const accepted = r.ok && !state.accepted.length ? [{ ...r.value, receivedAt: Date.now(), via: 'bawaan' as const }] : state.accepted;
  set(derive(true, accepted));
}

/** ponytail: DEV only. No official point within 10 km of the phone (or an older dummy set) = the dummy admin
 * publishes signed full + delta packages around it (stand-in for the dashboard). Full replaces the set as usual. */
export function ensureDevPointsNear(at: LngLat) {
  if (!__DEV__ || !state.onboarded) return;
  const stale = state.latest?.pkg.issuer.startsWith('Admin dummy') && state.latest.pkg.issuer !== DEV_ISSUER;
  if (!stale && state.points.some((p) => distanceM(at, p.lngLat) < 10_000)) return;
  const id = Math.max(0, ...state.accepted.map((a) => a.pkg.id)) + 1;
  for (const raw of signDevPackages(at, id)) {
    const r = verifyPackage(raw);
    if (r.ok) acceptPackage(r.value, 'bawaan');
  }
}

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useAppState = () => useSyncExternalStore(subscribe, () => state);
export const getPoint = (id: string) => state.points.find((p) => p.id === id);
