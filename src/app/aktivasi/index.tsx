import { router } from 'expo-router';
import { Lock, ScanLine } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';

import { StepRow } from '@/components/family/step-row';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FlowScreen } from '@/components/ui/nav-header';
import { QRPoster } from '@/components/ui/qr-poster';
import { StatusBadge } from '@/components/ui/status-badge';
import { Colors, IconSize, Spacing } from '@/constants/theme';
import { ensureOfficerKey, useOfficer } from '@/data/officer';
import { fingerprint, keyQr } from '@/features/officer-wire';
import { clock } from '@/features/clock';

// 14 — Aktifkan mode petugas · 17 — Perpanjang (key ran out or revoked). No login, no PIN: this phone's key is the identity.
export default function ActivationScreen() {
  const { pub, cert, role } = useOfficer();
  useEffect(() => {
    ensureOfficerKey();
  }, []);
  useEffect(() => {
    if (__DEV__ && pub) console.log(`[aktivasi] node scripts/sign-officer-cert.mjs ${keyQr(pub)}`); // public key only
  }, [pub]);

  const badge = role === 'habis' && cert ? `Habis sejak ${clock(new Date(cert.exp).toISOString(), true)}` : undefined;
  return (
    <FlowScreen title={badge ? 'Perpanjang kunci petugas' : 'Aktifkan mode petugas'} footer={
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Lock size={IconSize.inline} color={Colors.text2} />
          <AppText variant="caption" color={Colors.text2}>Kunci privat tetap di HP ini</AppText>
        </View>
        <Button label="Scan QR Balasan" Icon={ScanLine} disabled={!pub} onPress={() => router.push('/aktivasi/scan')} />
      </>
    }>
      {badge && <View style={{ alignItems: 'center' }}><StatusBadge status="terbatas" label={badge} /></View>}
      {pub && (
        <QRPoster value={keyQr(pub)} brand="Sigap · kode HP petugas" title="Tunjukkan ke admin" desc="Admin BPBD scan QR ini di posko utama"
          meta={`Kode HP: ${fingerprint(pub)}`} />
      )}
      <View style={{ gap: Spacing.md, paddingHorizontal: Spacing.xl }}>
        <StepRow n={1} text="Admin scan QR ini dan cek datamu" />
        <StepRow n={2} text="Scan QR balasan di layar admin" />
      </View>
    </FlowScreen>
  );
}
