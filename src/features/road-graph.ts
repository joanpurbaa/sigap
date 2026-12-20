// Walkable road graph cut from OSM vector tiles (the same tiles the map draws, so routes always follow drawn streets).
// Built on demand around a trip from the downloaded region (src/features/map/region.ts); no prebaked graph file.
// Pure (no expo imports): scripts/route-check.ts runs it under plain node.
import { VectorTile } from '@mapbox/vector-tile';
import { gunzipSync } from 'fflate';
import { PbfReader as Pbf } from 'pbf';

import type { BBox } from './map/extract';
import type { RoadGraph } from './route';

export type TileGetter = (z: number, x: number, y: number) => Promise<Uint8Array | undefined>;

const SKIP = new Set(['highway']); // motorways: no pedestrians

/** Clip segment to tile square (Liang-Barsky): tiles carry a buffer, neighbours must meet exactly at the edge. */
function clip([x0, y0]: number[], [x1, y1]: number[], ext: number) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0], [dx, ext - x0], [-dy, y0], [dy, ext - y0]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [[x0 + t0 * dx, y0 + t0 * dy], [x0 + t1 * dx, y0 + t1 * dy]];
}

export async function buildRoadGraph(tile: TileGetter, bbox: BBox, Z = 15): Promise<RoadGraph & { tiles: number }> {
  const lon2x = (lng: number) => ((lng + 180) / 360) * 2 ** Z;
  const lat2y = (lat: number) => ((1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2) * 2 ** Z;
  const x2lon = (x: number) => (x / 2 ** Z) * 360 - 180;
  const y2lat = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** Z))) * 180) / Math.PI;

  const ids = new Map<string, number>(); // "lng,lat" at 1e-5 (~1 m) -> node index; snaps tile-edge splits back together
  const coords: number[] = [];
  const edges = new Set<string>();
  const bridges = new Set<string>();
  const node = (lng: number, lat: number) => {
    const k = `${Math.round(lng * 1e5)},${Math.round(lat * 1e5)}`;
    let i = ids.get(k);
    if (i === undefined) { i = coords.length / 2; ids.set(k, i); coords.push(Math.round(lng * 1e5), Math.round(lat * 1e5)); }
    return i;
  };

  const [x0, x1] = [Math.floor(lon2x(bbox[0])), Math.floor(lon2x(bbox[2]))];
  const [y0, y1] = [Math.floor(lat2y(bbox[3])), Math.floor(lat2y(bbox[1]))];
  let tiles = 0;
  for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) {
    let data = await tile(Z, tx, ty);
    if (!data) continue;
    if (data[0] === 0x1f && data[1] === 0x8b) data = gunzipSync(data);
    const layer = new VectorTile(new Pbf(data)).layers.roads;
    if (!layer) continue;
    tiles++;
    for (let f = 0; f < layer.length; f++) {
      const feat = layer.feature(f);
      if (SKIP.has(String(feat.properties.kind)) || feat.properties.is_tunnel) continue;
      const ext = feat.extent;
      for (const line of feat.loadGeometry()) for (let i = 1; i < line.length; i++) {
        const s = clip([line[i - 1].x, line[i - 1].y], [line[i].x, line[i].y], ext);
        if (!s) continue;
        const [a, b] = s.map(([px, py]) => node(x2lon(tx + px / ext), y2lat(ty + py / ext)));
        if (a === b) continue;
        const key = a < b ? `${a},${b}` : `${b},${a}`;
        edges.add(key);
        if (feat.properties.is_bridge) bridges.add(key);
      }
    }
  }

  // Noding. Tiles are simplified per zoom, so an intersection vertex shared in OSM can vanish from one of the
  // two lines: streets then cross/touch on screen but not in the graph, and A* detours (seen: 450 m trip -> 1.2 km).
  // Fix: split crossing segments at the crossing, and hook dangling ends onto any street within SNAP_M.
  const SNAP_M = 4, CELL_M = 60, MPD = 111320;
  const kx = Math.cos((((bbox[1] + bbox[3]) / 2) * Math.PI) / 180);
  const X = (i: number) => (coords[2 * i] / 1e5) * MPD * kx, Y = (i: number) => (coords[2 * i + 1] / 1e5) * MPD;
  const segs = [...edges].map((e) => e.split(',').map(Number));
  const grid = new Map<string, number[]>();
  const cellsOf = ([a, b]: number[]) => {
    const out: string[] = [];
    for (let cx = Math.floor((Math.min(X(a), X(b)) - SNAP_M) / CELL_M); cx <= Math.floor((Math.max(X(a), X(b)) + SNAP_M) / CELL_M); cx++)
      for (let cy = Math.floor((Math.min(Y(a), Y(b)) - SNAP_M) / CELL_M); cy <= Math.floor((Math.max(Y(a), Y(b)) + SNAP_M) / CELL_M); cy++) out.push(`${cx},${cy}`);
    return out;
  };
  segs.forEach((s, i) => { for (const c of cellsOf(s)) (grid.get(c) ?? grid.set(c, []).get(c)!).push(i); });
  const splits: [number, number][][] = segs.map(() => []); // [t, node]
  const isBridge = (s: number[]) => bridges.has(s[0] < s[1] ? `${s[0]},${s[1]}` : `${s[1]},${s[0]}`);
  for (const [, list] of grid) for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
    const [a, b] = segs[list[p]], [c, d] = segs[list[q]];
    if (a === c || a === d || b === c || b === d) continue;
    if (isBridge(segs[list[p]]) !== isBridge(segs[list[q]])) continue; // a bridge over a street is not a junction
    const rx = X(b) - X(a), ry = Y(b) - Y(a), sx = X(d) - X(c), sy = Y(d) - Y(c);
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((X(c) - X(a)) * sy - (Y(c) - Y(a)) * sx) / den, u = ((X(c) - X(a)) * ry - (Y(c) - Y(a)) * rx) / den;
    if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) continue;
    const k = node((X(a) + t * rx) / MPD / kx, (Y(a) + t * ry) / MPD);
    if (splits[list[p]].some(([, m]) => m === k)) continue; // same pair met again in a neighbouring cell
    splits[list[p]].push([t, k]); splits[list[q]].push([u, k]);
  }
  const degree = new Map<number, number>();
  for (const [a, b] of segs) { degree.set(a, (degree.get(a) ?? 0) + 1); degree.set(b, (degree.get(b) ?? 0) + 1); }
  const extra: [number, number][] = [];
  for (const [v, dg] of degree) {
    if (dg !== 1) continue;
    let best: [number, number] | undefined, bd = SNAP_M;
    for (const i of grid.get(`${Math.floor(X(v) / CELL_M)},${Math.floor(Y(v) / CELL_M)}`) ?? []) {
      const [a, b] = segs[i];
      if (a === v || b === v) continue;
      const rx = X(b) - X(a), ry = Y(b) - Y(a), L = rx * rx + ry * ry || 1;
      const t = Math.max(0, Math.min(1, ((X(v) - X(a)) * rx + (Y(v) - Y(a)) * ry) / L));
      const dd = Math.hypot(X(a) + t * rx - X(v), Y(a) + t * ry - Y(v));
      if (dd < bd) { bd = dd; best = [i, t]; }
    }
    if (!best) continue;
    const [i, t] = best, [a, b] = segs[i];
    if (t < 1e-6) extra.push([v, a]); else if (t > 1 - 1e-6) extra.push([v, b]); else splits[i].push([t, v]);
  }
  edges.clear();
  const addEdge = (a: number, b: number) => { if (a !== b) edges.add(a < b ? `${a},${b}` : `${b},${a}`); };
  segs.forEach(([a, b], i) => {
    let prev = a;
    for (const [, k] of splits[i].sort((x, y) => x[0] - y[0])) { addEdge(prev, k); prev = k; }
    addEdge(prev, b);
  });
  for (const [a, b] of extra) addEdge(a, b);

  // Keep the biggest connected piece: islands (private compounds, clipped stubs) would give "no route" dead ends.
  const n = coords.length / 2;
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const e of edges) { const [a, b] = e.split(',').map(Number); adj[a].push(b); adj[b].push(a); }
  const comp = new Int32Array(n).fill(-1);
  let best = -1, bestSize = 0;
  for (let s = 0, c = 0; s < n; s++) {
    if (comp[s] !== -1) continue;
    const stack = [s]; comp[s] = c; let size = 0;
    while (stack.length) { const u = stack.pop()!; size++; for (const v of adj[u]) if (comp[v] === -1) { comp[v] = c; stack.push(v); } }
    if (size > bestSize) { best = c; bestSize = size; }
    c++;
  }
  const remap = new Int32Array(n).fill(-1);
  const nodes: number[] = [];
  for (let i = 0; i < n; i++) if (comp[i] === best) { remap[i] = nodes.length / 2; nodes.push(coords[2 * i], coords[2 * i + 1]); }
  const out: number[] = [];
  for (const e of edges) { const [a, b] = e.split(',').map(Number); if (remap[a] >= 0) out.push(remap[a], remap[b]); }
  return { scale: 1e5, nodes, edges: out, tiles };
}
