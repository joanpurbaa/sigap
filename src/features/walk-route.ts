// Offline walking route for the nav screen: road graph cut from the region tiles around the trip, rebuilt only when
// user/destination leave it (or the region grows). A* per GPS fix stays ~ms; the graph build is the slow part.
import { useEffect, useMemo, useRef, useState } from 'react';

import type { LngLat } from '@/data/types';

import type { BBox } from './map/extract';
import { regionTile, useRegion } from './map/region';
import { buildRoadGraph } from './road-graph';
import { createRouter, type Hazard } from './route';

const PAD = 0.015; // ~1.6 km around the trip: room for detours around hazards
const MAX_SPAN = 0.3; // ~33 km: bigger trips go to the online router (graph build would freeze the JS thread)
const inside = (b: BBox, [x, y]: LngLat) => x > b[0] && y > b[1] && x < b[2] && y < b[3];

export function useWalkRoute(user: LngLat | null, dest: LngLat | undefined, hazards: Hazard[]) {
  const { gen } = useRegion();
  const [g, setG] = useState<{ bbox: BBox; gen: number; route: ReturnType<typeof createRouter> }>();
  const building = useRef<string>(undefined);
  const fits = !!(g && user && dest && g.gen === gen && inside(g.bbox, user) && inside(g.bbox, dest));
  useEffect(() => {
    if (fits || !gen || !user || !dest) return;
    const bbox: BBox = [Math.min(user[0], dest[0]) - PAD, Math.min(user[1], dest[1]) - PAD, Math.max(user[0], dest[0]) + PAD, Math.max(user[1], dest[1]) + PAD];
    if (bbox[2] - bbox[0] > MAX_SPAN || bbox[3] - bbox[1] > MAX_SPAN) return;
    const key = `${gen}:${dest.join()}`;
    if (building.current === key) return; // one build per destination at a time; GPS fixes keep coming meanwhile
    building.current = key;
    buildRoadGraph(regionTile, bbox)
      .then((graph) => setG({ bbox, gen, route: createRouter(graph) }), () => {}) // no tiles there = online/bee-line fallback
      .finally(() => { if (building.current === key) building.current = undefined; });
  }, [fits, gen, user, dest]);
  return useMemo(() => (fits ? g!.route(user!, dest!, hazards) : null), [fits, g, user, dest, hazards]);
}
