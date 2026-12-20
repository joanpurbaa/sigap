// Street route where the offline graph (Palu only) does not reach, e.g. Bandung: OSRM foot profile online.
// ponytail: public FOSSGIS OSRM (routing.openstreetmap.de), fair-use/demo only. Release: own OSRM/Valhalla or
// per-area graph download at onboarding. No signal = null, and the screen falls back to the dotted bee-line.
import { useEffect, useRef, useState } from 'react';

import type { LngLat } from '@/data/types';
import { distanceM } from '@/features/geo';
import type { Hazard, Route } from '@/features/route';

const OSRM = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot';
const REFETCH_M = 50; // re-route after walking this far from the last request origin
const HAZARD_MARGIN_M = 30;

/** Metres from p to segment a-b (flat earth, fine at street scale). */
function segDist(p: LngLat, a: LngLat, b: LngLat) {
  const k = 111320, c = Math.cos((p[1] * Math.PI) / 180);
  const ax = (a[0] - p[0]) * k * c, ay = (a[1] - p[1]) * k, bx = (b[0] - p[0]) * k * c, by = (b[1] - p[1]) * k;
  const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}
const hits = (line: LngLat[], hz: Hazard[]) =>
  hz.some((h) => line.some((p, i) => i > 0 && segDist(h.lngLat, line[i - 1], p) < h.radius + HAZARD_MARGIN_M));

/** Shortest OSRM alternative that stays out of danger zones; if every alternative crosses one, the shortest + flag. */
export async function onlineWalkRoute(from: LngLat, to: LngLat, hazards: Hazard[]): Promise<Route | null> {
  const res = await fetch(`${OSRM}/${from.join(',')};${to.join(',')}?overview=full&geometries=geojson&alternatives=3`);
  if (!res.ok) return null;
  const json = (await res.json()) as { code: string; routes?: { distance: number; geometry: { coordinates: LngLat[] } }[] };
  if (json.code !== 'Ok' || !json.routes?.length) return null;
  const all = json.routes.map((r) => {
    const line: LngLat[] = [from, ...r.geometry.coordinates, to]; // OSRM starts/ends on the snapped street
    return { line, meters: r.distance, throughHazard: hits(line, hazards) };
  });
  return all.find((r) => !r.throughHazard) ?? all[0];
}

/** Online route, only while `enabled` (offline graph gave nothing). Keeps the last good route between fetches. */
export function useOnlineRoute(from: LngLat | null, to: LngLat | undefined, hazards: Hazard[], enabled: boolean) {
  const [route, setRoute] = useState<Route | null>(null);
  const origin = useRef<LngLat | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    if (!enabled || !from || !to || busy.current) return;
    if (origin.current && distanceM(origin.current, from) < REFETCH_M) return;
    busy.current = true;
    origin.current = from;
    onlineWalkRoute(from, to, hazards)
      .then((r) => r && setRoute(r), () => { origin.current = null; }) // failed = retry on the next GPS fix
      .finally(() => { busy.current = false; });
  }, [enabled, from, to, hazards]);
  return enabled ? route : null;
}
