// BMKG quake feed -> areas to make offline. Pure (no expo imports): scripts/region-check.ts runs it under node.
import type { LngLat } from '@/data/types';

export type Quake = { id: string; at: LngLat; mag: number; time: number };

/** Radius of heavy damage, not of how far people flee (they scatter 1-1000 km, PMC6382263; far away has signal).
 * ponytail: rough from Cianjur 2022 (M5.6) and Palu 2018 (M7.4); replace with BMKG shakemap MMI extent when available. */
export const damageKm = (mag: number) => (mag >= 7 ? 100 : mag >= 6 ? 50 : 25);
const km = ([a, b]: LngLat, [c, d]: LngLat) => Math.hypot((c - a) * Math.cos((((b + d) / 2) * Math.PI) / 180), d - b) * 111.32;

/** Strongest unseen M5+ quake of the last 24 h whose damage zone reaches `here`. Feed is untrusted network JSON. */
export function pickQuake(feed: unknown, here: LngLat, now: number, seen: string[]): Quake | null {
  const list = (feed as { Infogempa?: { gempa?: unknown } })?.Infogempa?.gempa;
  let best: Quake | null = null;
  for (const g of Array.isArray(list) ? list : [list]) {
    if (!g || typeof g !== 'object') continue;
    const { DateTime: id, Coordinates: c, Magnitude: m } = g as Record<string, unknown>;
    const [lat, lng] = String(c).split(',').map(Number), mag = Number(m), time = Date.parse(String(id));
    if (![lat, lng, mag, time].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    if (mag < 5 || now - time > 864e5 || time - now > 3e5 || seen.includes(String(id))) continue;
    const q: Quake = { id: String(id), at: [lng, lat], mag, time };
    if (km(here, q.at) <= damageKm(mag) && (!best || mag > best.mag)) best = q;
  }
  return best;
}
