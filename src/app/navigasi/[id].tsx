import type { CameraRef, LngLatBounds } from '@maplibre/maplibre-react-native';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CircleCheck, Route as RouteIcon, TriangleAlert } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SigapMap } from '@/components/map/sigap-map';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { SheetHandle } from '@/components/ui/sheet-handle';
import { Category, Colors, IconSize, Layout, Motion, Radius, Shadow, Spacing } from '@/constants/theme';
import { useAppState } from '@/data/store';
import type { LngLat } from '@/data/types';
import { formatDistance, walkMinutes } from '@/features/geo';
import { useUserLocation } from '@/features/location';
import { nearest } from '@/features/points';
import { useOnlineRoute } from '@/features/online-route';
import { useWalkRoute } from '@/features/walk-route';

const ARRIVED_M = 30;
const HAZARD_NEAR_M = 2000;
const TOP_STACK = 72; // back button + destination card height
const SHEET = 260; // approx sheet height incl. hazard note; keeps the route out from under it

function LiveDot() {
  const o = useSharedValue(1);
  useEffect(() => { o.set(withRepeat(withTiming(0.3, { duration: 800 }), -1, true)); }, [o]);
  const s = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success }, s]} />;
}

const boundsOf = (line: LngLat[]): LngLatBounds => {
  const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

// 01b — Navigasi: walking route along real streets (offline OSM graph), danger zones avoided when a detour exists.
export default function Navigasi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const { points } = useAppState();
  const user = useUserLocation();
  const cam = useRef<CameraRef>(null);
  const t = nearest(points, user, (p) => p.id === id)[0];
  const dest = t?.lngLat;
  const hazards = useMemo(() => points.filter((p) => p.cat === 'bahaya' && p.radius).map((p) => ({ lngLat: p.lngLat, radius: p.radius! })), [points]);
  const offline = useWalkRoute(user, dest, hazards); // re-routes on every GPS fix over the downloaded streets
  const online = useOnlineRoute(user, dest, hazards, !!user && !!dest && !offline); // outside the offline region
  const route = offline ?? online;
  const line = useMemo(() => route?.line ?? (user && dest ? [user, dest] : undefined), [route, user, dest]); // outside the street graph: dotted bee-line
  const shown = useMemo(() => points.filter((p) => p.id === id || p.cat === 'bahaya'), [points, id]);
  const [initialBounds] = useState(() => (line ? boundsOf(line) : undefined)); // frame once; later fixes must not yank the camera
  const framed = useRef(!!line);
  const hazard = nearest(points, user, (p) => p.cat === 'bahaya')[0];
  useEffect(() => { // GPS fix arrived after the screen opened: frame the route once
    if (!line || framed.current) return;
    framed.current = true;
    cam.current?.fitBounds(boundsOf(line), { padding: { top: top + TOP_STACK + Spacing.lg, bottom: SHEET + Spacing.lg, left: 40, right: 40 }, duration: 600 });
  }, [line, top]);
  if (!t) return null;

  const meters = route?.meters ?? t.dist;
  const arrived = t.dist < ARRIVED_M;
  const pad = { top: top + TOP_STACK + Spacing.lg, bottom: SHEET + Spacing.lg, left: 40, right: 40 };
  const fitRoute = () => line && cam.current?.fitBounds(boundsOf(line), { padding: pad, duration: 600 });

  return (
    <View style={{ flex: 1, backgroundColor: Colors.canvas }}>
      <SigapMap points={shown} user={user} route={line} routeStraight={!route} selectedId={t.id} center={user ?? t.lngLat} bounds={initialBounds}
        cameraRef={cam} padding={{ top: pad.top, bottom: pad.bottom }} />

      <View pointerEvents="box-none" style={{ position: 'absolute', top: top + Spacing.xs, left: Layout.screenMargin, right: Layout.screenMargin,
        flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
        <IconButton shape="map" Icon={ArrowLeft} label="Kembali" onPress={() => router.back()} />
        <Animated.View entering={FadeInDown.duration(Motion.slow)} style={{ flex: 1, gap: 2, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg,
          borderRadius: Radius.lg, backgroundColor: Colors.surface, boxShadow: Shadow.float }}>
          <AppText variant="overline" color={Category[t.cat].fg}>Menuju {Category[t.cat].label}</AppText>
          <AppText variant="title" numberOfLines={1}>{t.short}</AppText>
        </Animated.View>
      </View>

      <Animated.View entering={FadeInUp.duration(Motion.slow)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: bottom + Spacing.lg,
        paddingHorizontal: Layout.screenMargin, gap: Spacing.md, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
        backgroundColor: Colors.surface, boxShadow: Shadow.sheet }}>
        <View pointerEvents="box-none" style={{ position: 'absolute', right: Layout.screenMargin, top: -Layout.mapControl - Spacing.md }}>
          <IconButton shape="map" Icon={RouteIcon} label="Lihat seluruh rute" onPress={fitRoute} />
        </View>
        <SheetHandle />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h1" accessibilityLiveRegion="polite">{!user ? 'Mencari GPS…' : arrived ? 'Sudah dekat' : formatDistance(meters)}</AppText>
            <AppText color={Colors.text2} numberOfLines={1}>{!user ? 'Rute muncul setelah lokasi ketemu' : `±${walkMinutes(meters)} mnt jalan kaki · ${route ? 'lewat jalan' : 'garis lurus'}`}</AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.md, height: 32, borderRadius: Radius.full, backgroundColor: Colors.successBg }}>
            <LiveDot />
            <AppText variant="badge" color={Colors.success}>GPS tiap 5 dtk</AppText>
          </View>
        </View>

        {user && !route ? (
          <HazardNote tone="warn" title="Mencari rute jalan…" body="Di luar peta offline rute jalan butuh sinyal. Sementara garis putus-putus = arah garis lurus, bukan jalan." />
        ) : route?.throughHazard ? (
          <HazardNote title="Rute melewati zona bahaya" body="Tidak ada jalan lain dari posisimu. Lewati secepatnya dan ikuti arahan petugas." />
        ) : hazard && hazard.dist < HAZARD_NEAR_M ? (
          <HazardNote title={`Rute menghindari ${hazard.short}`} body={`Zona bahaya ${hazard.radius} m, ${formatDistance(hazard.dist)} dari kamu. Jangan memotong jalan.`} />
        ) : null}

        <Button label="Saya Sudah Sampai" Icon={CircleCheck} onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.dismissTo('/');
        }} />
      </Animated.View>
    </View>
  );
}

function HazardNote({ title, body, tone = 'danger' }: { title: string; body: string; tone?: 'danger' | 'warn' }) {
  const fg = tone === 'warn' ? Colors.warn : Colors.danger;
  return (
    <Animated.View entering={FadeIn.delay(Motion.base)} style={{ flexDirection: 'row', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, backgroundColor: tone === 'warn' ? Colors.warnBg : Colors.dangerBg }}>
      <TriangleAlert size={IconSize.button} color={fg} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="captionB" color={fg}>{title}</AppText>
        <AppText variant="caption" color={Colors.text2}>{body}</AppText>
      </View>
    </Animated.View>
  );
}
