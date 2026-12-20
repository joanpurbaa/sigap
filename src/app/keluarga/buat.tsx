import { router } from 'expo-router';
import { Info, KeyRound } from 'lucide-react-native';
import { useState } from 'react';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { InfoBox } from '@/components/ui/info-box';
import { FlowScreen } from '@/components/ui/nav-header';
import { Colors } from '@/constants/theme';
import { createLobby } from '@/data/family';
import { ensureFamilyMesh } from '@/features/family-mesh';

// K2 — names first, OTP comes after.
export default function BuatGrup() {
  const [group, setGroup] = useState('');
  const [name, setName] = useState('');
  const ok = !!group.trim() && !!name.trim();
  const go = () => {
    createLobby(group, name);
    ensureFamilyMesh();
    router.replace('/keluarga/kode');
  };
  return (
    <FlowScreen title="Buat Grup Keluarga" footer={<Button label="Buat Kode OTP" Icon={KeyRound} disabled={!ok} onPress={go} />}>
      <AppText variant="body2" color={Colors.text2}>Isi nama grup dan namamu. Kode OTP muncul setelah ini.</AppText>
      <FormField label="Nama grup" value={group} onChangeText={setGroup} placeholder="mis. Keluarga Lamato" maxLength={32} autoFocus />
      <FormField label="Nama kamu" value={name} onChangeText={setName} placeholder="mis. Raka" maxLength={24} />
      <InfoBox boxed Icon={Info} text="Grup baru tercipta setelah minimal 2 orang: kamu + 1 anggota keluarga yang memasukkan kode OTP." />
    </FlowScreen>
  );
}
