import { Redirect, router } from 'expo-router';
import { BluetoothSearching, CircleAlert, UserPlus } from 'lucide-react-native';
import { useEffect, useState } from 'react';

import { OtpInput } from '@/components/family/otp-code-card';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { InfoBox } from '@/components/ui/info-box';
import { FlowScreen } from '@/components/ui/nav-header';
import { Colors } from '@/constants/theme';
import { cancelJoin, joinFailed, startJoin, useFamily } from '@/data/family';
import { ensureFamilyMesh } from '@/features/family-mesh';

const SEARCH_MS = 60_000;

// K4 — join with the creator's OTP. The code never goes on air: Nearby carries only an HMAC proof of it.
export default function GabungGrup() {
  const { group, joining, meshError } = useFamily();
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const searching = !!joining && !joining.error;

  useEffect(() => {
    if (!searching) return;
    const t = setTimeout(() => joinFailed('Grup tidak ditemukan. Pastikan HP pembuat grup dekat dan kodenya masih berlaku.'), SEARCH_MS);
    return () => clearTimeout(t);
  }, [searching]);
  useEffect(() => cancelJoin, []); // leaving the screen stops the search

  if (group) return <Redirect href="/keluarga" />; // joined (or already in the 1 allowed group)
  const join = () => {
    startJoin(name, otp);
    ensureFamilyMesh();
  };
  const error = meshError ?? joining?.error;
  return (
    <FlowScreen title="Gabung Grup Keluarga" onBack={router.back} footer={
      <Button label={searching ? 'Mencari grup…' : 'Gabung Grup'} Icon={UserPlus} disabled={searching || !name.trim() || otp.length < 6} onPress={join} />}>
      <AppText variant="body2" color={Colors.text2}>Minta kode OTP 6 digit dari anggota keluarga yang membuat grup.</AppText>
      <FormField label="Nama kamu" value={name} onChangeText={setName} placeholder="mis. Ibu" maxLength={24} />
      <OtpInput value={otp} onChange={(v) => { setOtp(v); if (joining) cancelJoin(); }} />
      {error ? <InfoBox boxed Icon={CircleAlert} color={Colors.danger} text={error} />
        : <InfoBox boxed Icon={BluetoothSearching} text={searching ? 'Mencari HP pembuat grup di sekitar… Tanpa internet.' : 'Pastikan HP-mu dekat (±10–50 m) dengan HP pembuat grup. Tanpa internet.'} />}
    </FlowScreen>
  );
}
