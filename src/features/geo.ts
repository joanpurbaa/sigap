// Pure geo helpers: distance, bearing, Indonesian copy. No device APIs here.
import type { Polygon } from 'geojson';

import type { LngLat } from '@/data/types';

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;

export function distanceM([lng1, lat1]: LngLat, [lng2, lat2]: LngLat) {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Initial bearing, degrees clockwise from true north (0..360). */
export function bearingDeg([lng1, lat1]: LngLat, [lng2, lat2]: LngLat) {
  const y = Math.sin(rad(lng2 - lng1)) * Math.cos(rad(lat2));
  const x = Math.cos(rad(lat1)) * Math.sin(rad(lat2)) - Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lng2 - lng1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const DIRS = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
export const directionName = (deg: number) => DIRS[Math.round(deg / 45) % 8] ?? '–';

/** "450 m", "1,2 km" (Indonesian decimal comma, matches FigCraft copy). */
export function formatDistance(m: number) {
  if (!Number.isFinite(m)) return '–'; // no GPS fix yet
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

/** ~75 m/min on foot over rubble-free streets: 450 m = ±6 mnt (frame 07). */
export const walkMinutes = (m: number) => Math.max(1, Math.round(m / 75));

/** Closed ring approximating a circle, for danger zones drawn as a GeoJSON fill. */
export function circlePolygon([lng, lat]: LngLat, radiusM: number, steps = 48): Polygon {
  const ring: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 * Math.PI;
    ring.push([lng + (radiusM * Math.sin(t)) / (111320 * Math.cos(rad(lat))), lat + (radiusM * Math.cos(t)) / 111320]);
  }
  return { type: 'Polygon', coordinates: [ring] };
}

if (__DEV__) {
  // ponytail: inline self-check instead of a test runner; move to a test file once one exists.
  const braga: LngLat = [107.6098, -6.9147];
  const ne: LngLat = [107.6127, -6.9118]; // ~450 m north-east
  console.assert(Math.abs(distanceM(braga, ne) - 450) < 15, 'distanceM');
  console.assert(directionName(bearingDeg(braga, ne)) === 'timur laut', 'bearing');
  console.assert(formatDistance(1234) === '1,2 km' && formatDistance(447) === '450 m', 'formatDistance');
}
