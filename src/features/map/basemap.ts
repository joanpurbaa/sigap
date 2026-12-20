// Offline basemap: Protomaps PMTiles (OSM data) cut onto the phone (region.ts) + bundled glyphs, wired into a local style.
// MapLibre Native reads pmtiles://file:// and file:// glyph templates, so nothing touches the network.
import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useMemo, useState } from 'react';

import { GLYPHS } from './glyphs';
import { useRegion } from './region';

const styleTemplate = JSON.stringify(require('../../../assets/map/style.json'));

let ready: Promise<string> | undefined;

/** Idempotent; first call copies ~0.5 MB of glyphs into documents. Onboarding awaits it, the map reuses it. */
export function prepareBasemap() {
  ready ??= (async () => {
    const root = new Directory(Paths.document, 'glyphs');
    for (const g of GLYPHS) {
      const dir = new Directory(root, g.font);
      if (!dir.exists) dir.create({ intermediates: true });
      const dest = new File(dir, `${g.range}.pbf`);
      if (dest.exists) continue;
      const [a] = await Asset.loadAsync(g.module);
      new File(a.localUri!).copy(dest);
    }
    return styleTemplate.replace('{GLYPHS}', root.uri.replace(/\/$/, ''));
  })();
  ready.catch(() => (ready = undefined)); // allow retry after a failed copy
  return ready;
}

/** Style for the current region file; undefined until glyphs + the first region exist. Changes when the region grows. */
export function useBasemapStyle() {
  const { file } = useRegion();
  const [tpl, setTpl] = useState<string>();
  useEffect(() => { prepareBasemap().then(setTpl, () => {}); }, []); // failed copy = spinner stays; list tabs still work
  return useMemo(() => (tpl && file ? (JSON.parse(tpl.replace('{PMTILES}', file)) as StyleSpecification) : undefined), [tpl, file]);
}
