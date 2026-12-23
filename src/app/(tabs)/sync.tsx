import { router } from 'expo-router';
import { BatteryCharging, QrCode, ShieldCheck } from 'lucide-react-native';
import { Switch, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { Card, Screen } from '@/components/ui/screen';
import { StatusBadge } from '@/components/ui/status-badge';
import { SyncChannelRow } from '@/components/ui/sync-channel-row';
import { Colors, IconSize, Motion, Radius, Spacing } from '@/constants/theme';
import { useAppState } from '@/data/store';
import { clock } from '@/features/clock';
import { ago, issuedAgo } from '@/features/points';
import { HOME_KM } from '@/features/map/region';

// 03 — Sync & Update
export default function SyncScreen() {
  const { latest, points, accepted } = useAppState();
  const lastQr = accepted.filter((a) => a.via === 'qr').at(-1);
  // ponytail: Mesh/SMS rows are honest placeholders until the BLE relay + SMS listener land (PRD W-04/W-05).
  const channels = [
    { kind: 'mesh', title: 'Mesh Bluetooth', desc: 'Dari HP sekitar', status: 'netral', label: 'Segera hadir' },
    { kind: 'sms', title: 'SMS Resmi BPBD', desc: 'Lewat sinyal 2G', status: 'netral', label: 'Segera hadir' },
    { kind: 'qr', title: 'QR Posko', desc: lastQr ? `Scan terakhir ${ago(lastQr.receivedAt)}` : 'Belum pernah scan', status: 'netral', label: 'Manual' },
  ] as const;

  return (
    <Screen gap={Spacing.xxl} footer={
      <Button label="Scan QR Update" Icon={QrCode} onPress={() => router.push('/scan')} />
    }>
      <PageHeader title="Sync & Update" subtitle="Paket hanya diterima jika bertanda tangan BPBD" />

      <Animated.View entering={FadeInDown.duration(Motion.slow)}>
        <Card>
          <View style={{ flexDirection: 'row', gap: Spacing.lg, alignItems: 'center' }}>
            <Animated.View entering={ZoomIn.delay(Motion.base).springify()} style={{ width: 56, height: 56, borderRadius: Radius.lg, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={28} color={Colors.onPrimary} />
            </Animated.View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="overline" color={Colors.success}>Data resmi terbit</AppText>
              <AppText variant="display">{latest ? issuedAgo(latest.pkg) : 'Belum ada'}</AppText>
              <AppText variant="caption" color={Colors.text2}>
                {latest ? `Paket #${latest.pkg.id} · ${points.length} titik · ${(latest.bytes / 1024).toFixed(1).replace('.', ',')} KB` : 'Scan QR di posko'}
              </AppText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' }}>
            <StatusBadge status="verified" label={latest ? 'Tanda tangan valid' : 'Menunggu paket'} />
            <StatusBadge status="tersedia" label={`Peta offline ${HOME_KM} km`} />
          </View>
          {latest && <AppText variant="mono" color={Colors.muted}>SIG:ed25519 #{latest.pkg.id} · terbit {clock(latest.pkg.issuedAt, true)}</AppText>}
        </Card>
      </Animated.View>

      <View style={{ gap: Spacing.md }}>
        <AppText variant="h2">Jalur update</AppText>
        <Card gap={Spacing.xl} padding={Spacing.lg}>
          {channels.map((c, i) => (
            <Animated.View key={c.kind} entering={FadeInDown.delay(Motion.base + i * Motion.stagger)}>
              <SyncChannelRow {...c} />
            </Animated.View>
          ))}
        </Card>
      </View>

      <Animated.View entering={FadeInDown.delay(Motion.slow)}>
        <Card padding={Spacing.lg} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
          <View style={{ width: 44, height: 44, borderRadius: Radius.md, backgroundColor: Colors.warnBg, alignItems: 'center', justifyContent: 'center' }}>
            <BatteryCharging size={IconSize.tile} color={Colors.warn} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="title">Mode Hemat Baterai</AppText>
            <AppText variant="caption" color={Colors.text2}>Layar gelap & GPS hemat</AppText>
          </View>
          <Switch value={false} onValueChange={(on) => { if (on) router.push('/hemat'); }} accessibilityLabel="Mode Hemat Baterai"
            trackColor={{ false: Colors.border, true: Colors.secondary }} thumbColor={Colors.surface} />
        </Card>
      </Animated.View>
    </Screen>
  );
}
