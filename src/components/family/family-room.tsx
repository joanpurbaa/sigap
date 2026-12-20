import { ChevronDown, CircleAlert, EllipsisVertical, Lock, UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComposerDock } from '@/components/family/composer-dock';
import { FamilyChatBubble } from '@/components/family/family-chat-bubble';
import { AddMemberSheet, MembersSheet } from '@/components/family/family-sheets';
import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { InfoBox } from '@/components/ui/info-box';
import { Colors, IconSize, Layout, Spacing } from '@/constants/theme';
import { type Group, leaveGroup, newOtp, post, useFamily } from '@/data/family';
import { devSimulateMessage } from '@/features/family-dev';

const confirmLeave = (name: string) =>
  Alert.alert('Keluar dari grup?', `Pesan ${name} di HP ini ikut terhapus. Untuk kembali, minta kode OTP baru ke anggota grup.`, [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar grup', style: 'destructive', onPress: leaveGroup },
  ]);

// K5 — the group room is the tab itself (1 group, no list, no DM). Newest message at the bottom, next to the composer.
export function FamilyRoom({ group }: { group: Group }) {
  const { top } = useSafeAreaInsets();
  const { meshError } = useFamily();
  const [sheet, setSheet] = useState<'add' | 'members'>();
  const data = [...group.messages].reverse(); // inverted list

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: Colors.canvas }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingTop: top + Spacing.sm, paddingBottom: Spacing.md,
        paddingHorizontal: Layout.screenMargin, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${group.name}, lihat anggota`} onPress={() => setSheet('members')}
          onLongPress={__DEV__ ? devSimulateMessage : undefined} style={{ flex: 1, gap: Spacing.xs, minHeight: Layout.touch }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
            <AppText variant="h1" numberOfLines={1} style={{ flexShrink: 1 }}>{group.name}</AppText>
            <ChevronDown size={IconSize.button} color={Colors.text2} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Lock size={IconSize.badge} color={Colors.text2} />
            <AppText variant="caption" color={Colors.text2} numberOfLines={1}>{`${group.members.length} anggota · terenkripsi`}</AppText>
          </View>
        </Pressable>
        <IconButton shape="header" Icon={UserPlus} label="Tambah anggota" onPress={() => { newOtp(); setSheet('add'); }} />
        <IconButton shape="header" Icon={EllipsisVertical} color={Colors.text} label="Lainnya" onPress={() => confirmLeave(group.name)} />
      </View>
      {meshError && <View style={{ paddingHorizontal: Layout.screenMargin, paddingTop: Spacing.md }}><InfoBox boxed Icon={CircleAlert} color={Colors.danger} text={meshError} /></View>}
      {data.length ? (
        <FlatList inverted data={data} keyExtractor={(m) => m.id} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: Spacing.md, padding: Layout.screenMargin }}
          renderItem={({ item }) => <FamilyChatBubble msg={item} self={item.from === group.me} />} />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <AppText variant="body2" color={Colors.text2} style={{ textAlign: 'center', paddingHorizontal: Spacing.xxl }}>
            Belum ada pesan. Kirim “Saya Aman” supaya keluarga tahu kabarmu.
          </AppText>
        </View>
      )}
      <ComposerDock onStatus={(k, text) => post(k, text)} onSend={(text) => post('text', text)} />
      <AddMemberSheet visible={sheet === 'add'} onClose={() => setSheet(undefined)} />
      <MembersSheet group={group} visible={sheet === 'members'} onClose={() => setSheet(undefined)} />
    </KeyboardAvoidingView>
  );
}
