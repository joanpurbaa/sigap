import type { CameraRef } from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { LocateFixed, Navigation, Share2, ShieldCheck } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Share, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SigapMap } from '@/components/map/sigap-map';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { CapacityMeter } from '@/components/ui/capacity-meter';
import { CategoryChip } from '@/components/ui/category-chip';
import { IconButton } from '@/components/ui/icon-button';
import { IconTile } from '@/components/ui/icon-tile';
import { PressableScale } from '@/components/ui/pressable-scale';
import { SheetHandle } from '@/components/ui/sheet-handle';
import { StatusBadge } from '@/components/ui/status-badge';
import { SyncStatusPill } from '@/components/ui/sync-status-pill';
import { Category, Colors, IconSize, Layout, Radius, Shadow, Spacing, type CategoryKey } from '@/constants/theme';
import { useAppState } from '@/data/store';
import { COVERAGE_CENTER, useOutsideArea, useUserLocation } from '@/features/location';
import { useRegion } from '@/features/map/region';
import { isHelp, nearest } from '@/features/points';

const CHIPS: (CategoryKey | 'semua')[] = ['semua', 'bahaya', 'pengungsian', 'medis', 'air', 'toilet', 'cas'];

// 01 — Peta Darurat
export default function MapScreen() {
  const { top } = useSafeAreaInsets();
  const { points } = useAppState();
  const { job, progress, error, gen } = useRegion();
  const user = useUserLocation();
  const outside = useOutsideArea();
  const cam = useRef<CameraRef>(null);
  const framed = useRef(false);
  useEffect(() => { // first GPS fix after the map opened: fly there once, later fixes leave the camera alone
    if (!user || framed.current) return;
    const fly = () => {
      if (!cam.current) return void (t = setTimeout(fly, 200)); // camera ref attaches after the native map mounts
      framed.current = true;
      cam.current.flyTo({ center: user, zoom: 15, duration: 800 });
    };
    let t = setTimeout(fly, 0);
    return () => clearTimeout(t);
  }, [user]);
  const [cat, setCat] = useState<CategoryKey | 'semua'>('semua');
  const shown = useMemo(() => (cat === 'semua' ? points : points.filter((p) => p.cat === cat)), [points, cat]);
  const [picked, setPicked] = useState<string>();
  const [sheetH, setSheetH] = useState<number>(Layout.mapSheet); // sheet hugs its content; controls + map padding follow it
  // default pick: nearest help on Semua, nearest of the chosen category otherwise (bahaya included)
  const sel = nearest(shown, user, picked ? (p) => p.id === picked : cat === 'semua' ? isHelp : undefined)[0];

  return (
    <View style={{ flex: 1 }}>
      <SigapMap points={shown} user={user} center={user ?? COVERAGE_CENTER} selectedId={sel?.id} onSelect={setPicked} cameraRef={cam}
        padding={{ top: 140, bottom: sheetH - 24 }} />

      {/* MapTopScrim + top stack */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: top + Spacing.xs, gap: Spacing.md }}>
        {/* AppHeader: Google-Maps-style search pill (logo + placeholder); tap opens the Posko list + search */}
        <Animated.View entering={FadeInDown.duration(400)} style={{ marginHorizontal: Layout.screenMargin }}>
          <PressableScale accessibilityRole="search" accessibilityLabel="Cari posko atau tempat" onPress={() => router.navigate('/posko')}
            style={{ height: Layout.button, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg,
              borderRadius: Radius.full, backgroundColor: Colors.surface, boxShadow: Shadow.float }}>
            <ShieldCheck size={IconSize.nav} color={Colors.primary} />
            <AppText variant="body" color={Colors.muted} numberOfLines={1} style={{ flex: 1 }}>Cari posko atau tempat</AppText>
          </PressableScale>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, paddingHorizontal: Layout.screenMargin, paddingBottom: Spacing.xs }}>
            {CHIPS.map((k) => (
              <CategoryChip key={k} category={k} active={cat === k} onPress={() => { setCat(k); setPicked(undefined); }} />
            ))}
          </ScrollView>
        </Animated.View>

        {job || (!gen && error) ? (
          <Animated.View entering={FadeIn} style={{ marginHorizontal: Layout.screenMargin }} accessibilityLiveRegion="polite">
            <SyncStatusPill label={error ? 'Unduhan peta tertunda · lanjut saat ada sinyal'
              : `Mengunduh peta offline · ${progress ? Math.round((progress.bytes / Math.max(1, progress.total)) * 100) : 0}%`} />
          </Animated.View>
        ) : outside && (
          <Animated.View entering={FadeIn} style={{ marginHorizontal: Layout.screenMargin }} accessibilityLiveRegion="polite">
            <SyncStatusPill label="Kamu di luar Bandung · posisi memakai pusat kota" />
          </Animated.View>
        )}
      </View>

      {/* controls above the sheet */}
      <View pointerEvents="box-none" style={{ position: 'absolute', right: Layout.screenMargin, bottom: sheetH - 24 + Spacing.md, gap: Spacing.md, alignItems: 'flex-end' }}>
        <IconButton shape="map" Icon={LocateFixed} label="Ke lokasi saya" onPress={() => user && cam.current?.flyTo({ center: user, zoom: 15, duration: 800 })} />
        <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: Colors.surface + 'B3' }}>
          <AppText variant="mono" color={Colors.text2} style={{ fontSize: 10 }}>© OpenStreetMap · Protomaps</AppText>
        </View>
      </View>

      {/* bottom sheet: selected facility (defaults to nearest help) */}
      <View onLayout={(e) => setSheetH(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, bottom: -24, paddingBottom: 24 + Spacing.lg, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
        backgroundColor: Colors.surface, boxShadow: Shadow.sheet }}>
        <SheetHandle />
        {sel ? (
          <Animated.View key={sel.id} entering={FadeInUp.duration(300)} style={{ paddingHorizontal: Spacing.xl, gap: Spacing.md }}>
            <PressableScale accessibilityRole="button" accessibilityLabel={`Detail ${sel.name}`} onPress={() => router.push(`/posko/${sel.id}`)} style={{ gap: Spacing.md }}>
              <View style={{ flexDirection: 'row', gap: Spacing.md }}>
                <IconTile kind={sel.cat} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="overline" color={Category[sel.cat].fg}>{Category[sel.cat].label}</AppText>
                  <AppText variant="title" numberOfLines={2} style={{ fontSize: 17 }}>{sel.name}</AppText>
                </View>
              </View>
              {sel.cat !== 'bahaya' && <View style={{ flexDirection: 'row' }}><StatusBadge status={sel.status} label={sel.statusLabel} /></View>}
              {sel.cap && <CapacityMeter cap={sel.cap} />}
            </PressableScale>
            <View style={{ flexDirection: 'row', gap: Spacing.md, paddingTop: Spacing.xs }}>
              {sel.cat === 'bahaya'
                ? <Button label="Lihat detail zona" variant="dangerOutline" onPress={() => router.push(`/posko/${sel.id}`)} style={{ flex: 1 }} />
                : <Button label="Arahkan ke Posko" Icon={Navigation} onPress={() => router.push(`/navigasi/${sel.id}`)} style={{ flex: 1 }} />}
              <IconButton Icon={Share2} label="Bagikan lokasi" onPress={() => Share.share({ message: `${sel.name} (${sel.addr}) https://osm.org/?mlat=${sel.lngLat[1]}&mlon=${sel.lngLat[0]}` })} />
            </View>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn} style={{ padding: Spacing.xl, gap: Spacing.xs }}>
            <AppText variant="title">{points.length ? 'Belum ada titik di kategori ini' : 'Belum ada titik resmi'}</AppText>
            <AppText variant="caption" color={Colors.text2}>
              {points.length ? 'Pilih kategori lain atau Semua.' : 'Scan QR di posko terdekat untuk mengambil data BPBD.'}
            </AppText>
          </Animated.View>
        )}
      </View>
    </View>
  );
}
