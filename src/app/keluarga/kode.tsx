import { Redirect, router } from 'expo-router';
import { BluetoothSearching, CircleCheck, Lock, RefreshCw, Users } from 'lucide-react-native';
import { View } from 'react-native';

import { MemberRow } from '@/components/family/member-row';
import { OtpCodeCard, useCountdown } from '@/components/family/otp-code-card';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { InfoBox } from '@/components/ui/info-box';
import { FlowScreen } from '@/components/ui/nav-header';
import { Colors, Spacing } from '@/constants/theme';
import { closeLobby, newOtp, useFamily } from '@/data/family';
import { devSimulateJoin } from '@/features/family-dev';
import { clock } from '@/features/clock';

// K3 / K3b — lobby. "Masuk ke Grup" stays locked until a 2nd person joins (a group needs >= 2 people).
export default function KodeGrup() {
  const { lobby, group, nodeId, peers, meshError } = useFamily();
  const left = useCountdown(lobby?.expiresAt);
  if (!lobby) return <Redirect href="/keluarga" />;
  const members = group?.members ?? (lobby.pending ? [lobby.pending.me] : []);
  const back = () => {
    if (!group) closeLobby(); // nobody joined: the group was never created
    router.back();
  };
  const enter = () => {
    closeLobby(); // K6 opens a fresh code later
    router.dismissTo('/keluarga');
  };
  return (
    <FlowScreen title="Kode OTP Grup" onBack={back} footer={group
      ? <Button label="Masuk ke Grup" Icon={Users} onPress={enter} />
      : left ? <Button label="Masuk ke Grup" Icon={Lock} disabled /> : <Button label="Buat kode baru" Icon={RefreshCw} variant="outline" onPress={newOtp} />}>
      <AppText variant="body2" color={Colors.text2}>Bacakan kode ini ke anggota keluarga yang ada di dekatmu (±10–50 m).</AppText>
      <OtpCodeCard otp={lobby.otp} expiresAt={lobby.expiresAt} nearbyOn={!meshError} onLongPress={__DEV__ ? devSimulateJoin : undefined} />
      <View style={{ gap: Spacing.md }}>
        <AppText variant="overline" color={Colors.muted}>{`Anggota (${members.length})`}</AppText>
        {members.map((m) => (
          <MemberRow key={m.id} name={m.name} joined={m.id !== nodeId}
            desc={m.id === nodeId ? `Kamu${m.creator ? ' · pembuat grup' : ''}` : `Baru bergabung · ${clock(new Date(m.joinedAt).toISOString())}`} />
        ))}
      </View>
      {meshError ? <InfoBox Icon={BluetoothSearching} color={Colors.danger} text={meshError} />
        : group ? <InfoBox Icon={CircleCheck} color={Colors.success} text="Grup aktif. Anggota lain masih bisa gabung selama kode berlaku." />
        : <InfoBox Icon={BluetoothSearching} text={`Menunggu anggota lain memasukkan kode. Grup tercipta setelah minimal 2 orang.${peers ? ` ${peers} HP terhubung.` : ''}`} />}
    </FlowScreen>
  );
}
