import { router } from 'expo-router';
import { QrCode } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { InfoBox } from '@/components/ui/info-box';
import { PageHeader } from '@/components/ui/page-header';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Card, Screen } from '@/components/ui/screen';
import { SyncChannelRow } from '@/components/ui/sync-channel-row';
import { Colors, Spacing } from '@/constants/theme';
import { useOfficer } from '@/data/officer';
import { useAppState } from '@/data/store';
import { updateTitle } from '@/features/officer-copy';
import { clock } from '@/features/clock';

// 13 — Riwayat Kiriman. ponytail: no "Terkirim" state, nothing can confirm delivery until updates travel over Mesh (W-04).
export default function OutboxScreen() {
  const { pub, cert } = useOfficer();
  const { updates } = useAppState();
  const mine = updates.filter((u) => u.cert.pub === pub).reverse();

  return (
    <Screen gap={Spacing.xxl}>
      <PageHeader title="Riwayat kiriman" subtitle={`Semua ditandatangani kunci ${cert?.name ?? 'petugas'}`} />
      {mine.length > 0 && (
        <View style={{ gap: Spacing.sm }}>
          <AppText variant="overline" color={Colors.muted}>Dari HP ini ({mine.length})</AppText>
          <Card padding={Spacing.lg}>
            {mine.map((u) => (
              <PressableScale key={u.raw} accessibilityRole="button" accessibilityLabel={`Tampilkan QR ${updateTitle(u)}`}
                onPress={() => router.navigate({ pathname: '/petugas/qr', params: { at: u.update.at } })}>
                <SyncChannelRow kind={u.update.kind === 'point' ? u.update.point.cat : 'qr'} title={updateTitle(u)} desc={clock(new Date(u.update.at).toISOString(), true)}
                  status="netral" label="Lewat QR" />
              </PressableScale>
            ))}
          </Card>
        </View>
      )}
      <InfoBox Icon={QrCode} text={mine.length ? 'Tap satu kiriman untuk menampilkan QR-nya ke warga.' : 'Belum ada kiriman. Status posko dan titik baru yang kamu simpan muncul di sini.'} />
    </Screen>
  );
}
