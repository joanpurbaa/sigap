// On-device `pmtiles extract`: copies the tiles covering some areas out of a big remote PMTiles archive (HTTP range
// requests, no tile server) into one local archive that MapLibre reads via pmtiles://file://. Tiles already in the
// previous local archive are copied from disk, so adding an area never re-downloads what the phone has.
// Pure (no expo imports): scripts/region-check.ts runs it under plain node.
import { gzipSync } from 'fflate';
import { Compression, type Entry, findTile, type Header, SharedPromiseCache, type Source, zxyToTileId } from 'pmtiles';

export type BBox = [number, number, number, number]; // minLng, minLat, maxLng, maxLat
export type Area = { bbox: BBox; maxZoom: number };
/** Random-access writer for the output file. */
export type Sink = { write(offset: number, bytes: Uint8Array): Promise<void> };

// Our own archive on Cloudflare R2: Kota + Kabupaten Bandung, z0-15 (same box as SERVICE_BBOX).
// ponytail: r2.dev is rate-limited, development only. Launch needs a custom domain on the bucket.
export const REMOTE_TILES = 'https://pub-75bacbc5b0ca4dc4940096b3f5e20712.r2.dev/bandung.pmtiles';

const HEADER = 127;
const DATA_START = 16384; // root directory must sit inside the first 16 KiB; tile data starts right after
const GAP = 128 * 1024; // merge remote tiles closer than this into one request: latency (~0.7 s/request), not bandwidth, is the cost
const MAX_RANGE = 4 * 1024 * 1024;
const PARALLEL = 8;

const lngX = (lng: number, z: number) => Math.floor(((lng + 180) / 360) * 2 ** z);
const latY = (lat: number, z: number) => Math.floor(((1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2) * 2 ** z);
const clampT = (v: number, z: number) => Math.max(0, Math.min(2 ** z - 1, v));

/** Square bbox of `km` radius around a point (good enough for a download area). */
export function around([lng, lat]: [number, number], km: number): BBox {
  const dLat = km / 111.32, dLng = km / (111.32 * Math.cos((lat * Math.PI) / 180));
  return [lng - dLng, lat - dLat, lng + dLng, lat + dLat];
}

/** True when `a` is already fully inside one of `have` at the same or deeper zoom. */
export const covered = (a: Area, have: Area[]) =>
  have.some((h) => h.maxZoom >= a.maxZoom && h.bbox[0] <= a.bbox[0] && h.bbox[1] <= a.bbox[1] && h.bbox[2] >= a.bbox[2] && h.bbox[3] >= a.bbox[3]);

export function tileIds(areas: Area[]) {
  const ids = new Set<number>();
  for (const { bbox, maxZoom } of areas) for (let z = 0; z <= maxZoom; z++) {
    const [x0, x1] = [clampT(lngX(bbox[0], z), z), clampT(lngX(bbox[2], z), z)];
    const [y0, y1] = [clampT(latY(bbox[3], z), z), clampT(latY(bbox[1], z), z)];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) ids.add(zxyToTileId(z, x, y));
  }
  return [...ids].sort((a, b) => a - b);
}

type Archive = { source: Source; header: Header; cache: SharedPromiseCache };
async function openArchive(source: Source): Promise<Archive> {
  const cache = new SharedPromiseCache(400);
  return { source, cache, header: await cache.getHeader(source) };
}
/** Absolute byte range of one tile, or null when the archive has no such tile. */
async function locate({ source, header: h, cache }: Archive, id: number) {
  let off = h.rootDirectoryOffset, len = h.rootDirectoryLength;
  for (let depth = 0; depth <= 3; depth++) {
    const e = findTile(await cache.getDirectory(source, off, len, h), id);
    if (!e) return null;
    if (e.runLength > 0) return { offset: h.tileDataOffset + e.offset, length: e.length };
    off = h.leafDirectoryOffset + e.offset; len = e.length;
  }
  throw new Error('PMTiles directory too deep');
}

function varint(out: number[], v: number) { // tile ids pass 2^32 at z16+, so no bitwise ops
  while (v >= 0x80) { out.push((v % 0x80) | 0x80); v = Math.floor(v / 0x80); }
  out.push(v);
}
function serialize(entries: Entry[], gzip: boolean) {
  const o: number[] = [];
  varint(o, entries.length);
  let last = 0;
  for (const e of entries) { varint(o, e.tileId - last); last = e.tileId; }
  for (const e of entries) varint(o, e.runLength);
  for (const e of entries) varint(o, e.length);
  entries.forEach((e, i) => varint(o, i > 0 && e.offset === entries[i - 1].offset + entries[i - 1].length ? 0 : e.offset + 1));
  return gzip ? gzipSync(new Uint8Array(o), { mtime: 0 }) : new Uint8Array(o); // mtime 0: same input, same bytes
}
const concat = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
/** Root directory that fits the 16 KiB budget, spilling into leaf directories when needed (same idea as go-pmtiles). */
function directories(entries: Entry[], gzip: boolean) {
  const root = serialize(entries, gzip);
  if (root.length <= DATA_START - HEADER) return { root, leaves: new Uint8Array(0) };
  for (let size = 4096; ; size *= 2) {
    const parts: Uint8Array[] = [], rootEntries: Entry[] = [];
    let off = 0;
    for (let i = 0; i < entries.length; i += size) {
      const leaf = serialize(entries.slice(i, i + size), gzip);
      rootEntries.push({ tileId: entries[i].tileId, offset: off, length: leaf.length, runLength: 0 });
      parts.push(leaf); off += leaf.length;
    }
    const r = serialize(rootEntries, gzip);
    if (r.length <= DATA_START - HEADER) return { root: r, leaves: concat(parts) };
  }
}

function header(f: { rootLen: number; metaOff: number; metaLen: number; leafOff: number; leafLen: number; dataLen: number; addressed: number;
  entries: number; contents: number; src: Header; maxZoom: number; bbox: BBox }) {
  const b = new Uint8Array(HEADER), v = new DataView(b.buffer);
  b.set([0x50, 0x4d, 0x54, 0x69, 0x6c, 0x65, 0x73, 3]); // "PMTiles" v3
  const u64 = (at: number, n: number) => { v.setUint32(at, n % 2 ** 32, true); v.setUint32(at + 4, Math.floor(n / 2 ** 32), true); };
  [HEADER, f.rootLen, f.metaOff, f.metaLen, f.leafOff, f.leafLen, DATA_START, f.dataLen, f.addressed, f.entries, f.contents]
    .forEach((n, i) => u64(8 + 8 * i, n));
  v.setUint8(96, 0); // not clustered: disk-reused tiles come first, then download order
  v.setUint8(97, f.src.internalCompression);
  v.setUint8(98, f.src.tileCompression);
  v.setUint8(99, f.src.tileType);
  v.setUint8(100, 0);
  v.setUint8(101, f.maxZoom);
  const e7 = (at: number, deg: number) => v.setInt32(at, Math.round(deg * 1e7), true);
  e7(102, f.bbox[0]); e7(106, f.bbox[1]); e7(110, f.bbox[2]); e7(114, f.bbox[3]);
  v.setUint8(118, Math.min(f.maxZoom, 12));
  e7(119, (f.bbox[0] + f.bbox[2]) / 2); e7(123, (f.bbox[1] + f.bbox[3]) / 2);
  return b;
}

type Content = { from: Archive; offset: number; length: number; dst: number };
type Step = { from: Archive; offset: number; length: number; items: Content[] };

/**
 * Writes the archive for `areas` into `sink`. Work is split in steps (one disk copy batch or one HTTP range); `skip`
 * resumes after a previous run of the same inputs wrote that many leading steps. `onStep` reports the count of
 * leading steps that are safely on disk, so the caller can persist it. Returns the total file size.
 */
export async function extractArchive(o: {
  remote: Source; local?: Source; areas: Area[]; sink: Sink; skip?: number;
  onStep?: (done: number, total: number, bytes: number, totalBytes: number) => unknown;
}) {
  const remote = await openArchive(o.remote);
  const local = o.local && (await openArchive(o.local));
  const gzip = remote.header.internalCompression === Compression.Gzip;
  if (!gzip && remote.header.internalCompression !== Compression.None) throw new Error('unsupported PMTiles internal compression');
  if (local && local.header.tileCompression !== remote.header.tileCompression) throw new Error('local/remote tile compression differ');

  // 1. Plan: where each tile comes from, deduplicated (oceans/empty land share one tile body).
  const ids = tileIds(o.areas);
  const byKey = new Map<string, Content>();
  const tiles: { id: number; c: Content }[] = [];
  const where = async (id: number) => {
    const at = local && (await locate(local, id));
    return at ? { from: local!, pos: at } : { from: remote, pos: await locate(remote, id) };
  };
  for (let i = 0; i < ids.length; i += 256) { // concurrent lookups; the cache shares each directory fetch
    const chunk = ids.slice(i, i + 256);
    const found = await Promise.all(chunk.map(where));
    chunk.forEach((id, k) => {
      const { from, pos } = found[k];
      if (!pos) return;
      const key = `${from === remote ? 'r' : 'l'}${pos.offset}`;
      let c = byKey.get(key);
      if (!c) byKey.set(key, (c = { from, ...pos, dst: 0 }));
      tiles.push({ id, c });
    });
  }
  const contents = [...byKey.values()].sort((a, b) => (a.from === b.from ? a.offset - b.offset : a.from === remote ? 1 : -1));
  let dst = DATA_START;
  for (const c of contents) { c.dst = dst; dst += c.length; }

  // 2. Steps: merge neighbouring bodies into one read (fewer HTTP requests on a congested network).
  const steps: Step[] = [];
  for (const c of contents) {
    const s = steps.at(-1);
    if (s && s.from === c.from && c.offset - (s.offset + s.length) <= GAP && c.offset + c.length - s.offset <= MAX_RANGE) {
      s.length = c.offset + c.length - s.offset; s.items.push(c);
    } else steps.push({ from: c.from, offset: c.offset, length: c.length, items: [c] });
  }
  const totalBytes = dst - DATA_START;
  const doneBytes = (n: number) => steps.slice(0, n).reduce((b, s) => b + s.items.reduce((x, c) => x + c.length, 0), 0);

  // 3. Copy: fetch PARALLEL steps at once, write them in order (sink is append-only past its end, and a resumed run
  // must find every step before `skip` complete). ponytail: batch waits for its slowest request; a sliding window
  // is faster on bad links, add if field tests show stalls.
  let done = Math.min(o.skip ?? 0, steps.length);
  await o.onStep?.(done, steps.length, doneBytes(done), totalBytes);
  while (done < steps.length) {
    const batch = steps.slice(done, done + PARALLEL);
    const bufs = await Promise.all(batch.map(async (s) => {
      const b = new Uint8Array((await s.from.source.getBytes(s.offset, s.length, undefined, s.from.header.etag)).data);
      if (b.length < s.length) throw new Error('short read');
      return b;
    }));
    for (const [k, s] of batch.entries())
      for (const c of s.items) await o.sink.write(c.dst, bufs[k].subarray(c.offset - s.offset, c.offset - s.offset + c.length));
    done += batch.length;
    await o.onStep?.(done, steps.length, doneBytes(done), totalBytes);
  }

  // 4. Directories + metadata after the tile data, header + root at the front.
  const entries: Entry[] = [];
  for (const { id, c } of tiles) {
    const e = entries.at(-1), off = c.dst - DATA_START;
    if (e && e.tileId + e.runLength === id && e.offset === off) e.runLength++;
    else entries.push({ tileId: id, offset: off, length: c.length, runLength: 1 });
  }
  const { root, leaves } = directories(entries, gzip);
  const h = remote.header;
  const meta = new Uint8Array((await remote.source.getBytes(h.jsonMetadataOffset, h.jsonMetadataLength, undefined, h.etag)).data);
  await o.sink.write(dst, meta);
  await o.sink.write(dst + meta.length, leaves);
  const maxZoom = Math.min(h.maxZoom, Math.max(...o.areas.map((a) => a.maxZoom)));
  const bbox: BBox = [Math.min(...o.areas.map((a) => a.bbox[0])), Math.min(...o.areas.map((a) => a.bbox[1])),
    Math.max(...o.areas.map((a) => a.bbox[2])), Math.max(...o.areas.map((a) => a.bbox[3]))];
  await o.sink.write(0, concat([header({ rootLen: root.length, metaOff: dst, metaLen: meta.length, leafOff: dst + meta.length, leafLen: leaves.length,
    dataLen: totalBytes, addressed: tiles.length, entries: entries.length, contents: contents.length, src: h, maxZoom, bbox }), root]));
  return dst + meta.length + leaves.length;
}
