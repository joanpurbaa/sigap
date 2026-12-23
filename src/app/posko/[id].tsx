import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Clock, KeyRound, ListChecks, MessageSquareText, Navigation, Phone, Share2 } from 'lucide-react-native';
import { Linking, ScrollView, Share, View } from 'react-native';
import Animated, { FadeInDown, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SigapMap } from '@/components/map/sigap-map';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { CapacityMeter } from '@/components/ui/capacity-meter';
import { IconButton } from '@/components/ui/icon-button';
import { InfoRow } from '@/components/ui/info-row';
import { StatusBadge } from '@/components/ui/status-badge';
import { Category, Colors, Layout, Motion, Radius, Shadow, Spacing } from '@/constants/theme';
import { useAppState } from '@/data/store';
import { useUserLocation } from '@/features/location';
import { nearest } from '@/features/points';

// 07 — Detail Posko (pushed page, no tab bar)
export default function PoskoDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const { points, latest } = useAppState();
  const user = useUserLocation();
  const p = nearest(points, user, (x) => x.id === id)[0];
  if (!p) return null; // stale deep link after a full package replaced the point

  const hz = p.cat === 'bahaya';
  const rows = [
    { Icon: Clock, label: 'Jam operasional', value: p.hours },
    { Icon: ListChecks, label: hz ? 'Radius bahaya' : 'Layanan', value: hz ? `${p.radius} m` : p.services },
    { Icon: MessageSquareText, label: 'Catatan petugas', value: p.note },
    { Icon: KeyRound, label: 'Tanda tangan digital', value: p.by ? `${p.by} · kunci petugas disahkan BPBD` : `${latest?.pkg.issuer ?? 'BPBD'} · paket #${latest?.pkg.id ?? '-'}` },
  ].filter((r): r is typeof r & { value: string } => !!r.value);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.surface }}>
      {/* map takes whatever the sheet leaves: the sheet hugs its content (no empty white space) */}
      <View style={{ flex: 1, minHeight: Layout.detailHero }}>
        <SigapMap points={nearest(points, p.lngLat).slice(0, 6)} selectedId={p.id} center={p.lngLat} zoom={15.5} interactive={false} padding={{ top: 40, bottom: 24 }} />
      </View>
      <View style={{ position: 'absolute', top: top + Spacing.xs, left: Layout.screenMargin, right: Layout.screenMargin, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton shape="map" Icon={ArrowLeft} label="Kembali" onPress={() => router.back()} />
        <IconButton shape="map" Icon={Share2} label="Bagikan" onPress={() => Share.share({ message: `${p.name} (${p.addr}) https://osm.org/?mlat=${p.lngLat[1]}&mlon=${p.lngLat[0]}` })} />
      </View>

      <Animated.View entering={SlideInDown.duration(Motion.slow)} style={{ flexShrink: 1, marginTop: -24, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
        backgroundColor: Colors.surface, boxShadow: Shadow.sheet }}>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: Spacing.xl, paddingTop: Spacing.xxl, paddingBottom: hz ? bottom + Spacing.xl : Spacing.xl, gap: Spacing.xl }} showsVerticalScrollIndicator={false}>
          <View style={{ gap: Spacing.xs }}>
            <AppText variant="overline" color={Category[p.cat].fg}>{Category[p.cat].label}</AppText>
            <AppText variant="h1" accessibilityRole="header">{p.name}</AppText>
            {!hz && <View style={{ flexDirection: 'row', paddingTop: Spacing.sm }}><StatusBadge status={p.status} label={p.statusLabel} /></View>}
          </View>
          {p.cap && <CapacityMeter cap={p.cap} boxed />}
          <View style={{ gap: Spacing.lg }}>
            {rows.map((r, i) => (
              <Animated.View key={r.label} entering={FadeInDown.delay(Motion.slow + i * Motion.stagger)}>
                <InfoRow {...r} />
              </Animated.View>
            ))}
          </View>
        </ScrollView>
      </Animated.View>

      {!hz && (
        <View style={{ flexDirection: 'row', gap: Spacing.md, paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: bottom + Spacing.md,
          borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface }}>
          <Button label="Arahkan ke Posko" Icon={Navigation} onPress={() => router.push(`/navigasi/${p.id}`)} style={{ flex: 1 }} />
          {p.phone && <IconButton Icon={Phone} label={`Telepon ${p.short}`} onPress={() => Linking.openURL(`tel:${p.phone}`)} />}
        </View>
      )}
    </View>
  );
}
