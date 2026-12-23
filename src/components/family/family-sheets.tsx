import { View } from 'react-native';

import { MemberRow } from '@/components/family/member-row';
import { OtpCodeCard } from '@/components/family/otp-code-card';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { SheetModal } from '@/components/ui/sheet-modal';
import { Colors, Spacing } from '@/constants/theme';
import { closeLobby, type Group, type Member, useFamily } from '@/data/family';
import { devSimulateJoin } from '@/features/family-dev';
import { clock } from '@/features/clock';

const hhmm = (at: number) => clock(new Date(at).toISOString());

// K6 — add member: same OTP card in a sheet. Closing it closes the lobby.
// Local `visible`: a lobby left open by K3 must not pop this sheet over another screen.
export function AddMemberSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { lobby, meshError } = useFamily();
  const close = () => {
    closeLobby();
    onClose();
  };
  return (
    <SheetModal visible={visible && !!lobby} onClose={close}>
      <View style={{ gap: Spacing.xs }}>
        <AppText variant="h2">Tambah anggota</AppText>
        <AppText variant="body2" color={Colors.text2}>Bacakan kode ke anggota baru yang ada di dekatmu. Kode hangus dalam 5 menit.</AppText>
      </View>
      {lobby && <OtpCodeCard otp={lobby.otp} expiresAt={lobby.expiresAt} nearbyOn={!meshError} bordered onLongPress={__DEV__ ? devSimulateJoin : undefined} />}
      <Button label="Tutup" variant="text" onPress={close} />
    </SheetModal>
  );
}

/** Latest news per member: status beats text; nothing yet = pending. */
function news(g: Group, m: Member) {
  if (m.id === g.me) return { desc: `Kamu${m.creator ? ' · pembuat grup' : ''}`, pending: false };
  const last = g.messages.findLast((x) => x.from === m.id);
  if (!last) return { desc: 'Belum ada kabar sejak bergabung', pending: true };
  const label = last.kind === 'aman' ? 'Saya Aman' : last.kind === 'bantuan' ? 'Butuh Bantuan' : 'Pesan terakhir';
  return { desc: [label, last.kind !== 'text' && last.text, hhmm(last.at)].filter(Boolean).join(' · '), pending: false };
}

// K7 — tap the group name: every member + who has sent news since joining.
export function MembersSheet({ group, visible, onClose }: { group: Group; visible: boolean; onClose: () => void }) {
  const rows = group.members.map((m) => ({ m, ...news(group, m) }));
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <View style={{ gap: Spacing.xs }}>
        <AppText variant="h2" numberOfLines={1}>{group.name}</AppText>
        <AppText variant="body2" color={Colors.text2}>{`${rows.length} anggota · ${rows.filter((r) => !r.pending).length} sudah berkabar`}</AppText>
      </View>
      <View style={{ gap: Spacing.sm }}>
        {rows.map(({ m, desc, pending }) => <MemberRow key={m.id} name={m.name} desc={desc} joined={!pending} pending={pending} bordered />)}
      </View>
      <Button label="Tutup" variant="text" onPress={onClose} />
    </SheetModal>
  );
}
