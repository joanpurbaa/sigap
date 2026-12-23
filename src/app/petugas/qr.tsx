import { router, useLocalSearchParams } from 'expo-router';
import { QrCode, Sun, Tent } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { InfoBox } from '@/components/ui/info-box';
import { PageHeader } from '@/components/ui/page-header';
import { QRPoster } from '@/components/ui/qr-poster';
import { Screen } from '@/components/ui/screen';
import { Colors, IconSize, Spacing } from '@/constants/theme';
import { useOfficer } from '@/data/officer';
import { useAppState } from '@/data/store';
import { updateTitle } from '@/features/officer-copy';
import { clock } from '@/features/clock';

// 12 — QR Posko: one signed update as QR (fully offline). `at` = the one picked in Riwayat, else the newest.
export default function PostQrScreen() {
  const { at } = useLocalSearchParams<{ at?: string }>();
  const { pub } = useOfficer();
  const { updates } = useAppState();
  const mine = updates.filter((u) => u.cert.pub === pub);
  const u = mine.find((x) => String(x.update.at) === at) ?? mine.at(-1);

  return (
    <Screen gap={Spacing.xl}>
      <PageHeader title="QR posko" subtitle="Tunjukkan ke warga untuk di-scan" />
      {u ? (
        <>
          <QRPoster value={u.raw} brand="Sigap · update resmi BPBD" title="Scan dengan Sigap" desc={updateTitle(u)}
            meta={`${u.cert.post.name} · ${u.cert.name}\n${clock(new Date(u.update.at).toISOString(), true)}`} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Sun size={IconSize.inline} color={Colors.text2} />
            <AppText variant="caption" color={Colors.text2}>Kecerahan layar dinaikkan otomatis</AppText>
          </View>
        </>
      ) : (
        <>
          <InfoBox boxed Icon={QrCode} text="Belum ada update dari HP ini. Kirim status posko dulu, QR-nya muncul di sini." />
          <Button label="Isi Status Posko" Icon={Tent} onPress={() => router.navigate('/petugas')} />
        </>
      )}
    </Screen>
  );
}
