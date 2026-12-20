// Offline map region: ONE local PMTiles file cut on the phone from the remote OSM build (extract.ts), grown by areas:
// layer 1 = home radius at onboarding, layer 2 = damage zone after a strong BMKG quake (useRegionKeeper).
// Each growth writes region-<gen+1>.pmtiles (tiles already on disk are copied, not re-downloaded), then switches.
// A cut-off download resumes where it stopped (job.skip) on the next app start.
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { FetchSource, PMTiles, type Source } from 'pmtiles';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import type { LngLat } from '@/data/types';
import { COVERAGE_CENTER, locateOnce } from '@/features/location';

import { type Area, around, covered, extractArchive } from './extract';
import { damageKm, pickQuake, type Quake } from './quake';

// ponytail: Protomaps daily planet build (kept ~1 week). Production = BPBD copy on a CDN with HTTP range support.
const REMOTE_TILES = 'https://build.protomaps.com/20261218.pmtiles';
const QUAKE_FEED = 'https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json'; // BMKG: 15 latest M5+
const POLL_MS = 60_000;
export const HOME_KM = 15;
export const homeArea = (at: LngLat): Area => ({ bbox: around(at, HOME_KM), maxZoom: 15 });
/** Quake download order: whole damage zone at z14 first (streets, small), then full detail 25 km around home. */
const quakeAreas = (q: Quake, home: LngLat): Area[] => [{ bbox: around(q.at, damageKm(q.mag)), maxZoom: 14 }, { bbox: around(home, 25), maxZoom: 15 }];

type Job = { gen: number; areas: Area[]; skip: number; etag?: string };
type Saved = { gen: number; areas: Area[]; job?: Job; quakes: string[] };
export type Region = Saved & { file?: string; progress?: { bytes: number; total: number }; error?: boolean };

const dir = new Directory(Paths.document, 'region');
const stateFile = new File(Paths.document, 'region.json');
const tileFile = (gen: number) => new File(dir, `region-${gen}.pmtiles`);
let saved: Saved = { gen: 0, areas: [], quakes: [] };
try {
  if (stateFile.exists) saved = { ...saved, ...JSON.parse(stateFile.textSync()) };
} catch {} // corrupt state = no region yet; the keeper downloads home again
let region: Region = { ...saved, file: saved.gen ? tileFile(saved.gen).uri : undefined };
const listeners = new Set<() => void>();
function emit(patch: Partial<Region>, persist = false) {
  region = { ...region, ...patch };
  if (persist) {
    saved = { gen: region.gen, areas: region.areas, job: region.job, quakes: region.quakes };
    stateFile.write(JSON.stringify(saved));
  }
  listeners.forEach((l) => l());
}
export const useRegion = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => region);
export const getRegion = () => region;

/** pmtiles Source over a local file. Sync reads: one handle is shared by concurrent lookups, so seek+read must not interleave. */
function fileSource(file: File): Source & { close(): void } {
  const h = file.open(FileMode.ReadOnly);
  return {
    getKey: () => file.uri,
    getBytes: async (offset, length) => {
      h.offset = offset;
      const b = h.readBytesSync(length);
      return { data: b.byteOffset === 0 && b.byteLength === b.buffer.byteLength ? b.buffer : b.slice().buffer };
    },
    close: () => h.close(),
  };
}

let queue = Promise.resolve();
/** Make sure `area` is offline. Serialized: one job at a time, later calls wait (and usually find their area covered). */
export function ensureArea(area: Area) {
  const run = queue.then(() => (covered(area, region.areas) ? undefined : grow([...region.areas.filter((a) => !covered(a, [area])), area])));
  queue = run.catch(() => {});
  return run;
}

async function grow(areas: Area[]) {
  const remote = new FetchSource(REMOTE_TILES);
  const etag = (await new PMTiles(remote).getHeader()).etag;
  const gen = region.gen + 1;
  const prev = region.job;
  const resume = prev && prev.gen === gen && prev.etag === etag && JSON.stringify(prev.areas) === JSON.stringify(areas);
  const out = tileFile(gen);
  if (!dir.exists) dir.create({ intermediates: true });
  if (!resume && out.exists) out.delete();
  if (!out.exists) out.create();
  const job: Job = { gen, areas, etag, skip: resume ? prev.skip : 0 };
  emit({ job, error: false }, true);

  const local = region.gen ? fileSource(tileFile(region.gen)) : undefined;
  const h = out.open(FileMode.ReadWrite);
  try {
    await extractArchive({
      remote, local: local, areas, skip: job.skip,
      sink: {
        write: async (offset, bytes) => {
          if (offset > h.size!) { h.offset = h.size!; h.writeBytesSync(new Uint8Array(offset - h.size!)); } // offset past EOF would append
          h.offset = offset;
          h.writeBytesSync(bytes);
        },
      },
      onStep: (skip, _n, bytes, total) => emit({ job: { ...job, skip }, progress: { bytes, total } }, true),
    });
  } catch (e) {
    emit({ error: true });
    throw e;
  } finally {
    h.close();
    local?.close();
  }
  const old = region.gen;
  emit({ gen, areas, job: undefined, progress: undefined, file: out.uri }, true);
  if (old) tileFile(old).delete(); // MapLibre switched to the new style URL; an open fd survives unlink on Android/iOS
}

let reader: { gen: number; pm: PMTiles; src: ReturnType<typeof fileSource> } | undefined;
/** Raw (gzip) vector tile from the offline region, for the road graph. */
export async function regionTile(z: number, x: number, y: number) {
  if (!region.gen) return undefined;
  if (reader?.gen !== region.gen) {
    reader?.src.close();
    const src = fileSource(tileFile(region.gen));
    reader = { gen: region.gen, src, pm: new PMTiles(src, undefined, async (b) => b) }; // keep gzip; road-graph inflates
  }
  const t = await reader.pm.getZxy(z, x, y);
  return t && new Uint8Array(t.data);
}

/**
 * Mounted once behind onboarding: resumes an interrupted job, makes sure the home area exists, and while the app is
 * open polls BMKG; a strong quake whose damage zone reaches home grows the region (z14 zone, then z15 around home).
 * Uses home, not live GPS: no extra watcher (survival mode keeps GPS off), and people shelter near home.
 * ponytail: foreground polling only. Closed app = no trigger; add a server polling BMKG + FCM push when a backend exists.
 */
export function useRegionKeeper() {
  const { areas, job } = useRegion();
  const home = areas[0] ?? job?.areas[0];
  const at = home && ([(home.bbox[0] + home.bbox[2]) / 2, (home.bbox[1] + home.bbox[3]) / 2] as LngLat);
  const key = at?.join();
  useEffect(() => {
    if (!at) { // onboarded before regions existed (or state lost): home = where the phone is now
      locateOnce().then((p) => ensureArea(homeArea(p ?? COVERAGE_CENTER))).catch(() => {});
      return;
    }
    if (region.job) ensureArea(region.job.areas.at(-1)!).catch(() => {}); // resume a cut-off download
    let dead = false, busy = false;
    const check = async () => {
      if (dead || busy || AppState.currentState !== 'active') return;
      busy = true;
      try {
        const feed = await (await fetch(QUAKE_FEED)).json();
        const q = pickQuake(feed, at, Date.now(), region.quakes);
        if (!q) return;
        for (const a of quakeAreas(q, at)) await ensureArea(a);
        emit({ quakes: [...region.quakes.slice(-50), q.id] }, true); // only once on disk: a failed run retries next poll
      } catch {} finally { busy = false; } // no signal = keep what is on disk; next poll resumes
    };
    check();
    const t = setInterval(check, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => { dead = true; clearInterval(t); sub.remove(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
