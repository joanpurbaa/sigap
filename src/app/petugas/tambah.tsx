import { router } from 'expo-router';
import { ArrowLeft, LocateFixed, MapPinPlus, Move } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapPin } from '@/components/map/map-pin';
import { SigapMap } from '@/components/map/sigap-map';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { CategoryChip } from '@/components/ui/category-chip';
import { FormField } from '@/components/ui/form-field';
import { IconButton } from '@/components/ui/icon-button';
import { SegmentedStatus } from '@/components/ui/segmented';
import { SheetHandle } from '@/components/ui/sheet-handle';
import { Category, type CategoryKey, Colors, IconSize, Layout, Radius, Shadow, Spacing } from '@/constants/theme';
import { newPointId, submitUpdate, useOfficer } from '@/data/officer';
import { useAppState } from '@/data/store';
import type { LngLat, PointStatus } from '@/data/types';
import { COVERAGE_CENTER, useUserLocation } from '@/features/location';
import { MAX_NAME } from '@/features/officer-wire';

const coord = (n: number) => n.toFixed(5).replace('.', ',').replace('-', '−');

// 11 — Tambah Titik: the pin stays centred, the map moves under it
export default function AddPointScreen() {
  const { top, bottom } = useSafeAreaInsets();
  const { points } = useAppState();
  const { cert } = useOfficer();
  const user = useUserLocation();
  const [moved, setMoved] = useState<LngLat>();
  const [cat, setCat] = useState<CategoryKey>('air');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<PointStatus>('tersedia');
  const start = user ?? points.find((p) => p.id === cert?.post.id)?.lngLat ?? COVERAGE_CENTER;
  const at = moved ?? start;

  const save = () => {
    const sent = submitUpdate({ kind: 'point', point: { id: newPointId(), cat, name: name.trim(), lngLat: [+at[0].toFixed(6), +at[1].toFixed(6)], status: cat === 'bahaya' ? 'penuh' : status } });
    if (!sent) return Alert.alert('Titik belum tersimpan', 'Cek jam HP ini dan masa berlaku kunci petugas, lalu coba lagi.');
    setName('');
    setMoved(undefined);
    router.navigate({ pathname: '/petugas/qr', params: { at: sent } });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: Colors.canvas }}>
      <View style={{ flex: 1, minHeight: 120 }}>
        {/* remount once when the first GPS fix lands, so the map opens where the officer stands */}
        <SigapMap key={user ? 'gps' : 'start'} points={points} user={user} center={start} zoom={16} onCenter={setMoved} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: '50%', alignItems: 'center' }}><MapPin cat={cat} selected /></View>
        <View style={{ position: 'absolute', top: top + Spacing.xs, left: Layout.screenMargin, right: Layout.screenMargin, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <IconButton Icon={ArrowLeft} shape="map" label="Kembali" onPress={() => router.navigate('/petugas')} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: Layout.touch, paddingHorizontal: 14, borderRadius: Radius.full, backgroundColor: Colors.surface, boxShadow: Shadow.float }}>
            <Move size={IconSize.inline} color={Colors.info} />
            <AppText variant="captionB">Geser peta, pin tetap di tengah</AppText>
          </View>
        </View>
      </View>
      <View style={{ flexShrink: 1, backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, boxShadow: Shadow.sheet }}>
        <SheetHandle />
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: Spacing.lg, paddingHorizontal: Layout.screenMargin, paddingBottom: Spacing.lg }}>
          <View style={{ gap: Spacing.xs }}>
            <AppText variant="h2" accessibilityRole="header">{moved ? 'Titik baru di posisi pin' : 'Titik baru di lokasimu'}</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <LocateFixed size={IconSize.badge} color={Colors.info} />
              <AppText variant="caption" color={Colors.text2}>Lat {coord(at[1])} · Lng {coord(at[0])}</AppText>
            </View>
          </View>
          <View style={{ gap: Spacing.sm }}>
            <AppText variant="captionB" color={Colors.text2}>Kategori</AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
              {(Object.keys(Category) as CategoryKey[]).map((c) => <CategoryChip key={c} category={c} flat active={c === cat} onPress={() => setCat(c)} />)}
            </View>
          </View>
          <FormField label="Nama titik" value={name} onChangeText={setName} maxLength={MAX_NAME} placeholder="Contoh: Dapur Umum Masjid Raya" />
          {cat !== 'bahaya' && <SegmentedStatus label="Status" value={status} onChange={setStatus} />}
        </ScrollView>
        <View style={{ paddingHorizontal: Layout.screenMargin, paddingBottom: bottom + Spacing.sm }}>
          <Button label="Simpan Titik" Icon={MapPinPlus} disabled={!name.trim()} onPress={save} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
