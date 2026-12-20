// Offline walking route (A*) over a road graph cut from the downloaded tiles (src/features/road-graph.ts).
// Pure + import-free at runtime so scripts/route-check.ts can run it under plain node.
import type { LngLat } from '@/data/types';

export type RoadGraph = { scale: number; nodes: number[]; edges: number[] };
export type Hazard = { lngLat: LngLat; radius: number };
export type Route = { line: LngLat[]; meters: number; throughHazard: boolean };

const M_PER_DEG = 111320;
const HAZARD_COST = 25; // a street inside a danger zone "feels" 25x longer, so A* walks around when any detour exists
const HAZARD_MARGIN_M = 30;
const MAX_SNAP_M = 1000; // farther than this from any graph street = outside the graph, no street route

/** Flat-earth metres; error < 0.1% over a city, far cheaper than haversine inside the search loop. */
function metres(lng1: number, lat1: number, lng2: number, lat2: number) {
  const dx = (lng2 - lng1) * M_PER_DEG * Math.cos((lat1 * Math.PI) / 180);
  const dy = (lat2 - lat1) * M_PER_DEG;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createRouter(g: RoadGraph) {
  const n = g.nodes.length / 2;
  const lng = new Float64Array(n), lat = new Float64Array(n);
  for (let i = 0; i < n; i++) { lng[i] = g.nodes[2 * i] / g.scale; lat[i] = g.nodes[2 * i + 1] / g.scale; }
  // CSR adjacency: one flat array instead of 66k small ones.
  const deg = new Int32Array(n + 1);
  for (let e = 0; e < g.edges.length; e++) deg[g.edges[e] + 1]++;
  for (let i = 0; i < n; i++) deg[i + 1] += deg[i];
  const nbr = new Int32Array(g.edges.length), fill = deg.slice(0, n);
  for (let e = 0; e < g.edges.length; e += 2) {
    const a = g.edges[e], b = g.edges[e + 1];
    nbr[fill[a]++] = b; nbr[fill[b]++] = a;
  }

  function snap([x, y]: LngLat) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++) { const d = metres(x, y, lng[i], lat[i]); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  /** A* from `from` to `to`; null when either end lies outside the baked graph. */
  return function route(from: LngLat, to: LngLat, hazards: Hazard[] = []): Route | null {
    const s = snap(from), t = snap(to);
    if (metres(from[0], from[1], lng[s], lat[s]) > MAX_SNAP_M || metres(to[0], to[1], lng[t], lat[t]) > MAX_SNAP_M) return null;
    const danger = (a: number, b: number) => {
      const mx = (lng[a] + lng[b]) / 2, my = (lat[a] + lat[b]) / 2;
      return hazards.some((h) => metres(mx, my, h.lngLat[0], h.lngLat[1]) < h.radius + HAZARD_MARGIN_M);
    };
    const gScore = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
    const heap: [number, number][] = []; // [f, node] binary min-heap
    const push = (f: number, v: number) => {
      heap.push([f, v]);
      for (let i = heap.length - 1; i > 0;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    gScore[s] = 0; push(metres(lng[s], lat[s], lng[t], lat[t]), s);
    while (heap.length) {
      const [f, u] = pop();
      if (u === t) break;
      if (f - metres(lng[u], lat[u], lng[t], lat[t]) > gScore[u] + 1e-6) continue; // stale heap entry
      for (let k = deg[u]; k < deg[u + 1]; k++) {
        const v = nbr[k];
        const w = metres(lng[u], lat[u], lng[v], lat[v]) * (hazards.length && danger(u, v) ? HAZARD_COST : 1);
        if (gScore[u] + w < gScore[v]) { gScore[v] = gScore[u] + w; prev[v] = u; push(gScore[v] + metres(lng[v], lat[v], lng[t], lat[t]), v); }
      }
    }
    if (s !== t && prev[t] === -1) return null;

    const line: LngLat[] = [to];
    let meters = 0, throughHazard = false;
    for (let v = t; v !== -1; v = prev[v]) {
      line.push([lng[v], lat[v]]);
      const u = prev[v];
      if (u !== -1) { meters += metres(lng[u], lat[u], lng[v], lat[v]); throughHazard ||= hazards.length > 0 && danger(u, v); }
    }
    line.push(from);
    line.reverse();
    // first/last legs: phone -> nearest street, street -> gate
    meters += metres(from[0], from[1], lng[s], lat[s]) + metres(lng[t], lat[t], to[0], to[1]);
    return { line, meters, throughHazard };
  };
}

