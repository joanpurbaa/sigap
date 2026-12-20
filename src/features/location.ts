// Device location + compass. Screens never call expo-location directly.
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { LngLat } from '@/data/types';

// Demo city (Bandung): camera start before the first GPS fix, and home when location permission is denied.
export const COVERAGE_CENTER: LngLat = [107.61, -6.92];
const pick = (c: Location.LocationObjectCoords): LngLat => [c.longitude, c.latitude];

let last: LngLat | null = null; // shared, so only the first screen waits for a fix

/** Live phone position, GPS every 5 s (frame 01b copy). Null until the first fix or when permission is denied.
 * `live=false` = no watcher (survival mode). */
export function useUserLocation(live = true) {
  const [pos, setPos] = useState<LngLat | null>(last);
  useEffect(() => {
    if (!live) return;
    let sub: Location.LocationSubscription | undefined;
    let dead = false;
    const set = (p: LngLat) => { last = p; if (!dead) setPos(p); };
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

/** One-shot fix for survival mode: GPS on, one reading, off (frame 09). */
export async function locateOnce(): Promise<LngLat | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return last;
  const l = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return (last = pick(l.coords));
}
