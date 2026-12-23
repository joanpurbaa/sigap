import { router } from 'expo-router';
import { ChevronDown, ChevronRight, Megaphone, Phone, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Card, Screen } from '@/components/ui/screen';
import { StatusBadge } from '@/components/ui/status-badge';
import { Colors, IconSize, Layout, Motion, Radius, Spacing } from '@/constants/theme';
import { type Role, useOfficer } from '@/data/officer';
import { useAppState } from '@/data/store';
import { clock } from '@/features/clock';

const CONTACTS = [
  { title: 'Basarnas · 115', desc: 'Pencarian & pertolongan', tel: '115' },
  { title: 'Ambulans · 119', desc: 'Gawat darurat medis', tel: '119' },
];
// Only door to officer mode. Last in the scroll, quiet: residents never have to choose a role.
const OFFICER: Record<Role, string> = { warga: 'Saya petugas BPBD', dicabut: 'Saya petugas BPBD', habis: 'Perpanjang kunci petugas', petugas: 'Buka mode petugas' };
const call = (tel: string) => Linking.openURL(`tel:${tel}`);
const today = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

/** FigCraft ActionRow. Full-width tappable row: text left, action icon box right (thumb reach). */
function ActionRow({ Icon, title, desc, rowLabel, onPress }: {
  Icon: LucideIcon;
  title: string;
  desc: string;
  rowLabel: string;
  onPress: () => void;
}) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={rowLabel} onPress={onPress}
      style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md,
        paddingLeft: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.surface }}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="title" numberOfLines={1}>{title}</AppText>
        <AppText variant="caption" color={Colors.text2} numberOfLines={2}>{desc}</AppText>
      </View>
      <View style={{ width: Layout.button, height: Layout.button, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center',
        backgroundColor: Colors.brandBg }}>
        <Icon size={IconSize.tile} color={Colors.primary} />
      </View>
    </PressableScale>
  );
}

// 10 — Darurat (warga). Thumb-zone layout: header + info scroll at top, every action sits low (full-width rows),
// and the one action that matters most (Panggil 112) is docked at the bottom above the tab bar.
export default function DaruratScreen() {
  const { announcements } = useAppState();
  const { role } = useOfficer();
  const [tick, setTick] = useState(Date.now);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 30_000); // notice expiry while the app stays open
    return () => clearInterval(t);
  }, []);
  const [now, ...older] = announcements.filter((a) => !a.until || Date.parse(a.until) > tick);

  return (
    <Screen gap={Spacing.xl} footer={
      <Button label="Panggil 112" Icon={Phone} variant="danger" onPress={() => call('112')} />
    }>
      <PageHeader title="Darurat" subtitle="Arahan resmi BPBD & kontak penting" />

      {!now && (
        <Card gap={Spacing.xs}>
          <AppText variant="title">Belum ada arahan aktif</AppText>
          <AppText variant="caption" color={Colors.text2}>Arahan resmi BPBD muncul di sini setelah kamu menerima paket terbaru.</AppText>
        </Card>
      )}

      {now && (
        <Animated.View entering={FadeInDown.duration(Motion.slow)} layout={LinearTransition}>
          <Card gap={Spacing.md}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: Radius.md, backgroundColor: Colors.danger, alignItems: 'center', justifyContent: 'center' }}>
                <Megaphone size={IconSize.chip} color={Colors.onPrimary} />
              </View>
              <AppText variant="overline" color={Colors.danger}>Arahan resmi · {today(now.at) ? 'hari ini' : clock(now.at, true).split(',')[0]} {clock(now.at)}</AppText>
            </View>
            <AppText variant="title" style={{ fontSize: 17, lineHeight: 24 }}>{now.text}</AppText>
            <View style={{ flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' }}>
              <StatusBadge status="verified" label="Tanda tangan valid" />
              {now.until && <StatusBadge status="netral" label={`s.d. ${clock(now.until, true)}`} />}
            </View>
            {older.length > 0 && (
              <IconRowButton open={open} label={`${older.length} arahan sebelumnya`} onPress={() => setOpen(!open)} />
            )}
            {open && older.map((a, i) => (
              <Animated.View key={a.id} entering={FadeIn.delay(i * Motion.stagger)} style={{ gap: 2, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border }}>
                <AppText variant="caption" color={Colors.text2}>{clock(a.at, true)}</AppText>
                <AppText variant="body2">{a.text}</AppText>
              </Animated.View>
            ))}
          </Card>
        </Animated.View>
      )}

      <View style={{ gap: Spacing.md }}>
        <AppText variant="overline" color={Colors.muted}>Kontak darurat</AppText>
        {CONTACTS.map((c) => (
          <ActionRow key={c.tel} Icon={Phone} title={c.title} desc={c.desc} rowLabel={`Telepon ${c.title}`} onPress={() => call(c.tel)} />
        ))}
      </View>

      <Button label={OFFICER[role]} variant="text" onPress={() => router.push(role === 'petugas' ? '/petugas' : '/aktivasi')} />
    </Screen>
  );
}

function IconRowButton({ open, label, onPress }: { open: boolean; label: string; onPress: () => void }) {
  const Icon = open ? ChevronDown : ChevronRight;
  return (
    <PressableScale accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress}
      style={{ height: Layout.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <AppText variant="captionB" color={Colors.primary}>{label}</AppText>
      <Icon size={IconSize.inline} color={Colors.primary} />
    </PressableScale>
  );
}
