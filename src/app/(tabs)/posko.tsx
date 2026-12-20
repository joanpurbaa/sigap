import { router } from 'expo-router';
import { ArrowUpDown, BluetoothSearching, Tent } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { CategoryChip } from '@/components/ui/category-chip';
import { FacilityListItem } from '@/components/ui/facility-list-item';
import { PageHeader } from '@/components/ui/page-header';
import { PressableScale } from '@/components/ui/pressable-scale';
import { SearchField } from '@/components/ui/search-field';
import { Colors, IconSize, Layout, Motion, Radius, Spacing, type CategoryKey } from '@/constants/theme';
import { useAppState } from '@/data/store';
import { useUserLocation } from '@/features/location';
import { ago, nearest } from '@/features/points';

const CHIPS: (CategoryKey | 'semua')[] = ['semua', 'bahaya', 'pengungsian', 'medis', 'air', 'toilet', 'cas'];
const SORTS = { jarak: 'Jarak', nama: 'Nama' } as const;

// 02 — Daftar Posko, 08 — Daftar Posko · Kosong
export default function PoskoList() {
  const { top } = useSafeAreaInsets();
  const { points, latest } = useAppState();
  const user = useUserLocation();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<CategoryKey | 'semua'>('semua');
  const [sort, setSort] = useState<keyof typeof SORTS>('jarak');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const r = nearest(points, user, (p) => (cat === 'semua' || p.cat === cat) && (!needle || `${p.name} ${p.addr}`.toLowerCase().includes(needle)));
    return sort === 'nama' ? r.sort((a, b) => a.name.localeCompare(b.name, 'id')) : r;
  }, [points, user, q, cat, sort]);

  if (!points.length) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.canvas, paddingTop: top + Spacing.sm, paddingHorizontal: Layout.screenMargin }}>
        <PageHeader title="Posko terdekat" subtitle="Hanya data resmi BPBD yang tampil di sini" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.xxl }}>
          <Animated.View entering={ZoomIn.springify()} style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.brandBg, alignItems: 'center', justifyContent: 'center' }}>
            <Tent size={36} color={Colors.primary} />
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(Motion.fast)} style={{ gap: Spacing.sm, alignItems: 'center', maxWidth: 300 }}>
            <AppText variant="h2" style={{ textAlign: 'center' }}>Belum ada data posko</AppText>
            <AppText variant="body2" color={Colors.text2} style={{ textAlign: 'center' }}>
              Scan QR di posko terdekat, atau tunggu data resmi yang diteruskan HP lain.
            </AppText>
          </Animated.View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BluetoothSearching size={IconSize.inline} color={Colors.text2} />
            <AppText variant="caption" color={Colors.text2}>Mencari HP sekitar…</AppText>
          </View>
        </View>
      </View>
    );
  }

  const header = (
    <View style={{ gap: Spacing.lg, paddingBottom: Spacing.md }}>
      <PageHeader title="Posko terdekat" subtitle={`${points.length} titik resmi BPBD · diperbarui ${latest ? ago(latest.receivedAt) : '-'}`} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
        <View style={{ flex: 1 }}><SearchField value={q} onChangeText={setQ} /></View>
        <PressableScale accessibilityRole="button" accessibilityLabel={`Urutkan: ${SORTS[sort]}`} onPress={() => setSort(sort === 'jarak' ? 'nama' : 'jarak')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: Layout.input, paddingHorizontal: 14, borderRadius: Radius.md,
            backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }}>
          <ArrowUpDown size={IconSize.inline} color={Colors.primary} />
          <AppText variant="captionB" color={Colors.primary}>{SORTS[sort]}</AppText>
        </PressableScale>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -Layout.screenMargin }}
        contentContainerStyle={{ gap: Spacing.sm, paddingHorizontal: Layout.screenMargin }}>
        {CHIPS.map((k) => <CategoryChip key={k} category={k} active={cat === k} flat onPress={() => setCat(k)} />)}
      </ScrollView>
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: Colors.canvas }}
      contentContainerStyle={{ paddingTop: top + Spacing.sm, paddingHorizontal: Layout.screenMargin, paddingBottom: Spacing.xxl, gap: Spacing.md }}
      data={list}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={header}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={<AppText variant="body2" color={Colors.text2} style={{ textAlign: 'center', paddingTop: Spacing.xxl }}>Tidak ada titik yang cocok.</AppText>}
      renderItem={({ item, index }) => (
        <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * Motion.stagger)} layout={LinearTransition}>
          <FacilityListItem point={item} onPress={() => router.push(`/posko/${item.id}`)} />
        </Animated.View>
      )}
    />
  );
}
