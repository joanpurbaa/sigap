// Web admin basemap: Bandung (demo city, offline) + Kota Palu (mock BPBD package #413) in ONE archive.
// Tiles already in the existing archive are copied, only new ones are fetched. Run: node scripts/build-web-tiles.ts
import { closeSync, existsSync, openSync, readSync, renameSync, writeSync } from 'node:fs';

import { FetchSource, type Source } from 'pmtiles';

import { extractArchive } from '../src/features/map/extract.ts';

const REMOTE = 'https://build.protomaps.com/20261218.pmtiles';
const OUT = new URL('../../sigap-web/public/tiles.pmtiles', import.meta.url).pathname;

const file = (path: string): Source => ({
  getKey: () => path,
  getBytes: async (offset, length) => {
    const fd = openSync(path, 'r'), buf = Buffer.alloc(length);
    const n = readSync(fd, buf, 0, length, offset);
    closeSync(fd);
    return { data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + n) };
  },
});
const tmp = `${OUT}.part`, fd = openSync(tmp, 'w');
await extractArchive({
  remote: new FetchSource(REMOTE),
  local: existsSync(OUT) ? file(OUT) : undefined,
  areas: [
    { bbox: [107.24, -7.32, 107.95, -6.8], maxZoom: 15 }, // Kota + Kabupaten Bandung
    { bbox: [119.76, -1.0, 119.98, -0.79], maxZoom: 15 }, // Kota Palu (pins 119.83..119.91, -0.94..-0.86)
  ],
  sink: { write: async (offset, bytes) => { writeSync(fd, bytes, 0, bytes.length, offset); } },
  onStep: (d, n, bytes, total) => process.stdout.write(`\r${d}/${n} · ${(bytes / 1e6).toFixed(1)}/${(total / 1e6).toFixed(1)} MB`),
});
closeSync(fd);
renameSync(tmp, OUT);
console.log(`\n${OUT}`);
