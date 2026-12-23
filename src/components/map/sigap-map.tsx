import { Camera, type CameraRef, GeoJSONSource, Layer, type LngLatBounds, Map, Marker } from '@maplibre/maplibre-react-native';
import type { FeatureCollection } from 'geojson';
import { type Ref, useMemo } from 'react';
import { ActivityIndicator, type StyleProp, View, type ViewStyle } from 'react-native';

import { MapPin } from '@/components/map/map-pin';
import { AppText } from '@/components/ui/app-text';
import { UserDot } from '@/components/map/user-dot';
import { alpha, Colors, Motion, Spacing } from '@/constants/theme';
import type { LngLat, Point } from '@/data/types';
import { circlePolygon } from '@/features/geo';
import { useBasemapStyle } from '@/features/map/basemap';
import { useRegion } from '@/features/map/region';

/** Offline map of verified points. Pins = native Markers; hazard radius = GeoJSON fill (scales with zoom). */
export function SigapMap({ points, user, route, routeStraight, selectedId, onSelect, center, bounds, zoom = 14.5, interactive = true, cameraRef, onCenter, padding, style }: {
  points: Point[];
  user?: LngLat | null;
  route?: LngLat[]; // walking path, drawn under the pins like a nav app
  routeStraight?: boolean; // no street data there: dotted bee-line instead
  selectedId?: string;
  onSelect?: (id: string | undefined) => void;
  center: LngLat;
  bounds?: LngLatBounds; // initial frame instead of center/zoom (e.g. a whole route)
  zoom?: number;
  interactive?: boolean;
  cameraRef?: Ref<CameraRef>;
  onCenter?: (at: LngLat) => void; // map centre after the user drags it (11 Tambah Titik)
  padding?: { top?: number; bottom?: number };
  style?: StyleProp<ViewStyle>;
}) {
  const mapStyle = useBasemapStyle(); // undefined until the first offline region is on disk
  const { error } = useRegion();

  const zones = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: points.filter((p) => p.radius).map((p) => ({ type: 'Feature', properties: {}, geometry: circlePolygon(p.lngLat, p.radius!) })),
  }), [points]);

  if (!mapStyle) {
    return (
      <View style={[{ flex: 1, backgroundColor: Colors.subtle, alignItems: 'center', justifyContent: 'center' }, style]}>
        {error
          ? <AppText variant="caption" color={Colors.text2} style={{ textAlign: 'center', paddingHorizontal: Spacing.xl }}>Peta belum terunduh. Titik bantuan tetap bisa dibuka di tab Posko.</AppText>
          : <ActivityIndicator color={Colors.primary} />}
      </View>
    );
  }
  return (
    <Map style={[{ flex: 1 }, style]} mapStyle={mapStyle} logo={false} attribution={false} compass={false}
      dragPan={interactive} touchZoom={interactive} doubleTapZoom={interactive} touchRotate={false} touchPitch={false}
      contentInset={padding && { top: padding.top ?? 0, bottom: padding.bottom ?? 0, left: 0, right: 0 }}
      onRegionDidChange={onCenter && ((e) => { if (e.nativeEvent.userInteraction) onCenter(e.nativeEvent.center as LngLat); })}
      onPress={() => onSelect?.(undefined)}>
      <Camera ref={cameraRef} initialViewState={bounds ? { bounds, padding: { top: 24, bottom: 24, left: 40, right: 40 } } : { center, zoom }} minZoom={9} maxZoom={17} />
      <GeoJSONSource id="zones" data={zones}>
        <Layer id="zone-fill" type="fill" paint={{ 'fill-color': alpha(Colors.danger, '29') }} />
        <Layer id="zone-line" type="line" paint={{ 'line-color': Colors.danger, 'line-width': 1.5, 'line-dasharray': [3, 2] }} />
      </GeoJSONSource>
      {route && route.length > 1 && (
        <GeoJSONSource id="route" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route } }}>
          <Layer id="route-casing" type="line" layout={{ 'line-join': 'round', 'line-cap': 'round' }}
            paint={{ 'line-color': Colors.surface, 'line-opacity': routeStraight ? 0 : 1, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 5, 17, 14] }} />
          <Layer id="route-line" type="line" layout={{ 'line-join': 'round', 'line-cap': 'round' }}
            paint={{ 'line-color': Colors.primary, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 3, 17, 9], 'line-dasharray': routeStraight ? [0.5, 2] : [1, 0] /* always set: an omitted prop keeps the old dash on native */ }} />
        </GeoJSONSource>
      )}
      {user && <Marker id="me" lngLat={user}><UserDot /></Marker>}
      {points.map((p, i) => {
        const on = p.id === selectedId;
        return (
          <Marker key={`${p.id}-${on}`} id={p.id} lngLat={p.lngLat} anchor="bottom" selected={on}
            onPress={() => onSelect?.(p.id)}>
            <MapPin cat={p.cat} selected={on} label={on ? p.short : undefined} delay={Math.min(i, 12) * Motion.stagger} />
          </Marker>
        );
      })}
    </Map>
  );
}
