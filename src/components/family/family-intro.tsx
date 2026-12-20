import { router } from 'expo-router';
import { Keyboard, Users } from 'lucide-react-native';
import { View } from 'react-native';

import { StepRow } from '@/components/family/step-row';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { InfoBox } from '@/components/ui/info-box';
import { PageHeader } from '@/components/ui/page-header';
import { Card, Screen } from '@/components/ui/screen';
import { Colors, IconSize, Radius, Spacing } from '@/constants/theme';

const STEPS = ['Satu orang membuat grup dan mendapat kode OTP', 'Bacakan kodenya ke keluarga yang ada di dekatmu', 'Grup aktif setelah minimal 2 orang bergabung'];

// K1 — no group yet. Both entry points docked low; "Buat" is the one Primary.
export function FamilyIntro() {
  return (
    <Screen gap={Spacing.xl} footer={
      <View style={{ gap: Spacing.md }}>
        <Button label="Gabung pakai OTP" Icon={Keyboard} variant="outline" onPress={() => router.push('/keluarga/gabung')} />
        <Button label="Buat Grup Keluarga" Icon={Users} onPress={() => router.push('/keluarga/buat')} />
      </View>
    }>
      <PageHeader title="Keluarga" subtitle="Grup keluarga offline · maks 1 grup per HP" official={false} />
      <View style={{ alignItems: 'center', gap: Spacing.lg }}>
        <View style={{ width: 72, height: 72, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.brandBg }}>
          <Users size={IconSize.nav + 8} color={Colors.primary} />
        </View>
        <View style={{ gap: Spacing.sm, paddingHorizontal: Spacing.lg }}>
          <AppText variant="h2" style={{ textAlign: 'center' }}>Tetap terhubung saat sinyal hilang</AppText>
          <AppText variant="body2" color={Colors.text2} style={{ textAlign: 'center' }}>Kabari keluarga lewat HP di sekitar, tanpa internet dan tanpa pulsa.</AppText>
        </View>
      </View>
      <Card gap={Spacing.md}>
        <AppText variant="overline" color={Colors.muted}>Cara kerja</AppText>
        {STEPS.map((t, i) => <StepRow key={t} n={i + 1} text={t} />)}
      </Card>
      <InfoBox Icon={Users} color={Colors.text2} text="Tidak ada chat pribadi. Semua pesan terbuka untuk seluruh anggota grup." />
    </Screen>
  );
}
