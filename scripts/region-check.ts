// Self-check: on-device extract (src/features/map/extract.ts) + road graph (src/features/road-graph.ts) + A* (route.ts)
// against the real Protomaps build, like the phone does it. Needs internet. Run: node scripts/region-check.ts
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { closeSync, openSync, readFileSync, readSync, statSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { FetchSource, PMTiles, type Source } from 'pmtiles';

import { around, covered, extractArchive } from '../src/features/map/extract.ts';
import { damageKm, pickQuake } from '../src/features/map/quake.ts';
import { buildRoadGraph } from '../src/features/road-graph.ts';
import { createRouter } from '../src/features/route.ts';

const REMOTE = 'https://build.protomaps.com/20261218.pmtiles';
const fileSource = (path: string): Source => ({
  getKey: () => path,
  getBytes: async (offset, length) => {
    const fd = openSync(path, 'r'), buf = Buffer.alloc(length);
    const n = readSync(fd, buf, 0, length, offset);
    closeSync(fd);
    return { data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + n) };
  },
});
const sinkTo = (path: string, mode = 'w') => {
  const fd = openSync(path, mode);
  return { fd, sink: { write: async (offset: number, bytes: Uint8Array) => { writeSync(fd, bytes, 0, bytes.length, offset); } } };
};
let fetched = 0;
const remote = new FetchSource(REMOTE);
const counting: Source = { getKey: () => REMOTE, getBytes: async (o, l, s, e) => { fetched += l; return remote.getBytes(o, l, s, e); } };

const braga: [number, number] = [107.6098, -6.9147];
const home = { bbox: around(braga, 2), maxZoom: 15 };
const wider = { bbox: around(braga, 4), maxZoom: 15 };
assert.ok(covered(home, [wider]) && !covered(wider, [home]), 'covered()');

// 1. Fresh extract, then a wider one that must reuse the first file's tiles from disk.
const a = join(tmpdir(), 'sigap-a.pmtiles'), b = join(tmpdir(), 'sigap-b.pmtiles');
let t0 = performance.now();
let w = sinkTo(a);
const sizeA = await extractArchive({ remote: counting, areas: [home], sink: w.sink,
  onStep: (d, n) => { if (d === 0) console.log(`plan ${Math.round(performance.now() - t0)} ms, ${n} steps`); } });
closeSync(w.fd);
const fetchedA = fetched;
fetched = 0;
w = sinkTo(b);
const sizeB = await extractArchive({ remote: counting, local: fileSource(a), areas: [wider], sink: w.sink });
closeSync(w.fd);
assert.equal(statSync(b).size, sizeB);
console.log(`extract 2 km ${(sizeA / 1e6).toFixed(1)} MB (fetched ${(fetchedA / 1e6).toFixed(1)}) · 4 km ${(sizeB / 1e6).toFixed(1)} MB (fetched ${(fetched / 1e6).toFixed(1)}) · ${Math.round(performance.now() - t0)} ms`);
assert.ok(fetched < sizeB, 'wider extract reused the local tiles (a full re-download fetches > its size)');
execFileSync('pmtiles', ['verify', b], { stdio: 'inherit' }); // reference implementation reads our directories

// 1b. Cut off mid-way, then resume with skip: same bytes as the uninterrupted run.
const c = join(tmpdir(), 'sigap-c.pmtiles');
let stoppedAt = 0;
w = sinkTo(c);
await extractArchive({ remote, areas: [home], sink: w.sink, onStep: (d) => { if (d > 0) { stoppedAt = d; throw new Error('cut'); } } })
  .then(() => assert.fail('should stop'), (e) => assert.equal(e.message, 'cut'));
closeSync(w.fd);
w = sinkTo(c, 'r+');
await extractArchive({ remote, areas: [home], sink: w.sink, skip: stoppedAt });
closeSync(w.fd);
assert.ok(readFileSync(c).equals(readFileSync(a)), 'resumed file == uninterrupted file');

// 1c. BMKG trigger (feed shape from gempaterkini.json).
const now = Date.parse('2026-12-19T07:00:00Z');
const g = (DateTime: string, Coordinates: string, Magnitude: string) => ({ DateTime, Coordinates, Magnitude });
const feed = { Infogempa: { gempa: [
  g('2026-12-19T06:03:03+00:00', '-4.92,130.44', '6.9'), // far away (Maluku)
  g('2026-12-19T05:00:00+00:00', '-7.10,107.50', '5.4'), // ~23 km from Braga: inside 25 km
  g('2026-12-19T04:00:00+00:00', '-7.30,107.60', '6.2'), // ~43 km: inside 50 km, stronger -> wins
  g('2026-12-17T04:00:00+00:00', '-6.92,107.61', '7.5'), // older than 24 h
  g('bad', 'x', 'NaN'),
] } };
assert.equal(pickQuake(feed, braga, now, [])?.mag, 6.2);
assert.equal(pickQuake(feed, braga, now, ['2026-12-19T04:00:00+00:00'])?.mag, 5.4, 'seen quakes skipped');
assert.equal(pickQuake({ Infogempa: { gempa: feed.Infogempa.gempa[0] } }, braga, now, []), null, 'single object feed, too far');
assert.equal(pickQuake('<html>', braga, now, []), null, 'garbage feed');
assert.deepEqual([damageKm(5.4), damageKm(6.2), damageKm(7.4)], [25, 50, 100]);

// 2. Byte-identical tiles vs the remote archive.
const pb = new PMTiles(fileSource(b)), pr = new PMTiles(remote);
const tileAt = ([lng, lat]: [number, number], z: number) => [z, Math.floor(((lng + 180) / 360) * 2 ** z),
  Math.floor(((1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2) * 2 ** z)];
for (const [z, x, y] of [tileAt(braga, 0), tileAt(braga, 10), tileAt(braga, 15), tileAt([braga[0] + 0.03, braga[1] - 0.03], 15)]) {
  const [l, r] = [await pb.getZxy(z, x, y), await pr.getZxy(z, x, y)];
  assert.deepEqual(new Uint8Array(l!.data), new Uint8Array(r!.data), `tile ${z}/${x}/${y}`);
}

// 3. Road graph from the local file + route along it.
t0 = performance.now();
const graph = await buildRoadGraph(async (z, x, y) => {
  const t = await pb.getZxy(z, x, y);
  return t && new Uint8Array(t.data);
}, around(braga, 3));
const route = createRouter(graph);
const alun: [number, number] = [107.6073, -6.9218], itb: [number, number] = [107.6107, -6.8915];
const r = route(braga, alun)!, f = route(braga, itb)!;
assert.ok(r && r.meters > 800 && r.meters < 2000, `Braga-Alun-alun ${Math.round(r?.meters)} m`);
assert.ok(f && f.meters > 2600 && f.meters < 5000, `Braga-ITB ${Math.round(f?.meters)} m`);
const mid: [number, number] = [(braga[0] + alun[0]) / 2, (braga[1] + alun[1]) / 2];
const h = route(braga, alun, [{ lngLat: mid, radius: 80 }])!;
assert.ok(h.meters > r.meters || h.throughHazard, 'hazard changes route or is flagged');
console.log(`ok · graph ${graph.nodes.length / 2} nodes from ${graph.tiles} tiles · ${Math.round(r.meters)} m · ITB ${Math.round(f.meters)} m · avoid ${Math.round(h.meters)} m · ${Math.round(performance.now() - t0)} ms`);
