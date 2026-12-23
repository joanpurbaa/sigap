import { useBatteryLevel } from 'expo-battery';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BatteryLow, Clock, LocateFixed } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Compass } from '@/components/ui/compass';
import { FacilityListItem } from '@/components/ui/facility-list-item';
import { StatusBadgeDark } from '@/components/ui/status-badge';
import { Colors, Dark, IconSize, Layout, Motion, Spacing, StatusDark } from '@/constants/theme';
import { useAppState } from '@/data/store';
import { directionName, formatDistance } from '@/features/geo';
import { locateOnce, useUserLocation } from '@/features/location';
import { capLeft, headingLine, isHelp, issuedAgo, nearest } from '@/features/points';

// ponytail: rough drain in survival mode (dark UI, no map, GPS on demand) ≈ 1.7%/h; replace with measured value from field tests.
const HOURS_PER_PCT = 31 / 18;

// 09 — Mode Hemat Baterai (true black, no map render, GPS on demand)
export default function Hemat() {
  const { top, bottom } = useSafeAreaInsets();
  const { points, latest } = useAppState();
  const watched = useUserLocation(false);
  const [fix, setFix] = useState(watched);
  const [locating, setLocating] = useState(false);
  const battery = useBatteryLevel();
  const pct = battery >= 0 ? Math.round(battery * 100) : undefined;

  const [first, ...rest] = nearest(points, fix, isHelp).slice(0, 4);
  const cap = first && capLeft(first);
  const badge = first && (first.status === 'penuh' ? StatusDark.penuh.label
    : cap !== undefined ? `${first.statusLabel ?? StatusDark[first.status].label} · ${cap} tempat` : first.statusLabel);
  const locate = async () => {
    setLocating(true);
    setFix(await locateOnce().finally(() => setLocating(false)));
  };

  return (
    <View style={{ flex: 1, backgroundColor: Dark.canvas }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingTop: top + Spacing.sm, paddingHorizontal: Layout.screenMargin, gap: Spacing.xl, paddingBottom: Spacing.xl }}>
        <View style={{ gap: Spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BatteryLow size={IconSize.inline} color={Dark.warn} />
            <AppText variant="overline" color={Dark.warn}>Mode hemat baterai</AppText>
          </View>
          <AppText variant="h1" color={Dark.text} accessibilityRole="header">Bantuan terdekat</AppText>
          <AppText variant="caption" color={Dark.text2}>
            {pct === undefined ? 'Layar gelap · GPS hanya saat diminta' : `Baterai ${pct}% · cukup ±${Math.round(pct * HOURS_PER_PCT)} jam di mode ini`}
          </AppText>
        </View>

        {!first && <AppText variant="body2" color={Dark.text2}>Belum ada titik resmi BPBD. Scan QR di posko terdekat.</AppText>}
        {first && (
          <Animated.View entering={FadeIn.duration(Motion.slow)} style={{ gap: Spacing.lg, padding: Spacing.xl, borderRadius: 20, backgroundColor: Dark.surface }}>
            <View style={{ flexDirection: 'row', gap: Spacing.lg }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="overline" color={Colors.accent}>Posko terdekat</AppText>
                <AppText variant="display" color={Dark.text}>{formatDistance(first.dist)}</AppText>
                <AppText variant="title" color={Dark.text}>{first.name}</AppText>
                <AppText variant="caption" color={Dark.text2}>Arah {headingLine(first).toLowerCase()}</AppText>
              </View>
              {!Number.isNaN(first.bearing) && <Compass size="small" bearing={first.bearing} />}
            </View>
            <View style={{ flexDirection: 'row' }}>
              <StatusBadgeDark status={first.status} label={badge} />
            </View>
          </Animated.View>
        )}

        {first && (
          <View style={{ gap: Spacing.sm }}>
            <AppText variant="overline" color={Dark.text2}>Terdekat lainnya</AppText>
            {rest.map((p, i) => (
              <Animated.View key={p.id} entering={FadeInDown.delay(Motion.base + i * Motion.stagger)}>
                <FacilityListItem dark point={p} meta={`${formatDistance(p.dist)} · arah ${directionName(p.bearing)}`} />
              </Animated.View>
            ))}
          </View>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <Clock size={IconSize.inline} color={Dark.text2} />
          <AppText variant="caption" color={Dark.text2}>Data resmi terbit {latest ? issuedAgo(latest.pkg) : '-'}</AppText>
        </View>
      </ScrollView>

      <View style={{ gap: Spacing.sm, paddingHorizontal: Layout.screenMargin, paddingBottom: bottom + Spacing.lg }}>
        <AppText variant="caption" color={Dark.text2} style={{ textAlign: 'center' }}>GPS menyala 5 detik, lalu mati otomatis</AppText>
        <Button label={locating ? 'Mencari lokasi…' : 'Perbarui Lokasi Saya'} Icon={LocateFixed} variant="primaryDark" disabled={locating} onPress={locate} />
        <Button label="Keluar mode hemat" variant="textOnDark" onPress={() => router.back()} />
      </View>
    </View>
  );
}
