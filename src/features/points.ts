// Point/announcement queries shared by screens: nearest-first sort, display strings.
import { Category } from '@/constants/theme';
import type { LngLat, Package, Point } from '@/data/types';
import { bearingDeg, directionName, distanceM, walkMinutes } from '@/features/geo';

export type Near = Point & { dist: number; bearing: number };

/** `from` null (no GPS fix yet) keeps package order and leaves dist/bearing NaN; copy helpers render that as "–". */
export function nearest(points: Point[], from: LngLat | null, filter?: (p: Point) => boolean): Near[] {
  return points
    .filter((p) => !filter || filter(p))
    .map((p) => ({ ...p, dist: from ? distanceM(from, p.lngLat) : NaN, bearing: from ? bearingDeg(from, p.lngLat) : NaN }))
    .sort((a, b) => (from ? a.dist - b.dist : 0));
}

export const isHelp = (p: Point) => p.cat !== 'bahaya';
export const catLabel = (p: Point) => Category[p.cat].label;
/** "450 m · ±6 mnt jalan kaki" */
/** "Timur laut · ±6 mnt jalan kaki" */
export const headingLine = (n: Near) => {
  if (Number.isNaN(n.dist)) return 'Menunggu lokasi GPS…';
  const d = directionName(n.bearing);
  return `${d[0].toUpperCase()}${d.slice(1)} · ±${walkMinutes(n.dist)} mnt jalan kaki`;
};
export const capLeft = (p: Point) => (p.cap ? Math.max(0, p.cap[1] - p.cap[0]) : undefined);

/** "4 mnt lalu", "baru saja", "2 jam lalu", "kemarin 19.40" */
export function ago(ts: number, now = Date.now()) {
  const m = Math.floor((now - ts) / 60000);
  if (m < 1) return 'baru saja';
  if (m < 60) return `${m} mnt lalu`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} jam lalu`;
  return `${Math.floor(m / 1440)} hari lalu`;
}

/** Age of the official data itself: issuedAt, not when this phone received it. */
export const issuedAgo = (pkg: Package) => ago(Date.parse(pkg.issuedAt));
