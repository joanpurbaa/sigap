// Device location + compass. Screens never call expo-location directly.
import * as Location from 'expo-location';
import { useEffect, useState, useSyncExternalStore } from 'react';

import type { LngLat } from '@/data/types';
import { clampToService } from '@/features/service-area';

export { COVERAGE_CENTER, inServiceArea, SERVICE_BBOX } from '@/features/service-area';
const pick = (c: Location.LocationObjectCoords): LngLat => [c.longitude, c.latitude];

let last: LngLat | null = null; // shared, so only the first screen waits for a fix (already clamped to Bandung)
let outside = false;
const listeners = new Set<() => void>();
/** Store a raw fix clamped to the service area; returns what the UI should show. */
const keep = (raw: LngLat) => {
  const r = clampToService(raw);
  last = r.at;
  if (outside !== r.outside) { outside = r.outside; listeners.forEach((l) => l()); }
  return r.at;
};
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
/** True when the last fix came from outside Bandung and was replaced by the city centre. */
export const useOutsideArea = () => useSyncExternalStore(subscribe, () => outside);

/** Live phone position, GPS every 5 s (frame 01b copy). Null until the first fix or when permission is denied.
 * `live=false` = no watcher (survival mode). */
export function useUserLocation(live = true) {
  const [pos, setPos] = useState<LngLat | null>(last);
  useEffect(() => {
    if (!live) return;
    let sub: Location.LocationSubscription | undefined;
    let dead = false;
    const set = (p: LngLat) => { const at = keep(p); if (!dead) setPos(at); };
    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted || dead) return;
      // cached fix first: instant, works with no signal; the watcher refines it
      Location.getLastKnownPositionAsync().then((l) => { if (l && !last) set(pick(l.coords)); }, () => {});
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 5 },
        (l) => set(pick(l.coords)),
      );
      if (dead) sub.remove();
    })().catch(() => {}); // no GPS = stay null; never block the map
    return () => {
      dead = true;
      sub?.remove();
    };
  }, [live]);
  return pos;
}

/** One-shot fix for survival mode: GPS on, one reading, off (frame 09). Never hangs: 10 s cap, then the cached fix, then `last`. */
export async function locateOnce(): Promise<LngLat | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return last;
  const cap = new Promise<null>((res) => setTimeout(() => res(null), 10_000));
  const l = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), cap]).catch(() => null);
  const fix = l ?? (await Location.getLastKnownPositionAsync().catch(() => null));
  return fix ? keep(pick(fix.coords)) : last;
}
