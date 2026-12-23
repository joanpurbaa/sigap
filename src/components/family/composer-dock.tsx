import { LifeBuoy, Send, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Colors, IconSize, Layout, Radius, Spacing, Type } from '@/constants/theme';
import { MAX_TEXT } from '@/features/family-crypto';

function QuickStatus({ label, Icon, fg, bg, onPress }: { label: string; Icon: typeof ShieldCheck; fg: string; bg: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={`Kirim status ${label}`} onPress={onPress}
      style={{ flex: 1, height: Layout.touch, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.full, backgroundColor: bg }}>
      <Icon size={IconSize.chip} color={fg} />
      <AppText variant="chip" color={fg}>{label}</AppText>
    </PressableScale>
  );
}

/** FigCraft QuickStatusBar + ChatComposer, docked above the tab bar. One-tap status first: it needs no typing. */
export function ComposerDock({ onStatus, onSend }: { onStatus: (k: 'aman' | 'bantuan', text: string) => void; onSend: (text: string) => void }) {
  const [text, setText] = useState('');
  const send = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };
  const status = (k: 'aman' | 'bantuan') => {
    onStatus(k, text); // typed text rides along as the place, e.g. "Di Posko Taman Tegallega"
    setText('');
  };
  return (
    <View style={{ gap: Spacing.sm, paddingVertical: Spacing.md, paddingHorizontal: Layout.screenMargin, backgroundColor: Colors.surface,
      borderTopWidth: 1, borderTopColor: Colors.border }}>
      <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
        <QuickStatus label="Saya Aman" Icon={ShieldCheck} fg={Colors.success} bg={Colors.successBg} onPress={() => status('aman')} />
        <QuickStatus label="Butuh Bantuan" Icon={LifeBuoy} fg={Colors.danger} bg={Colors.dangerBg} onPress={() => status('bantuan')} />
      </View>
      <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
        <TextInput value={text} onChangeText={setText} placeholder="Tulis pesan singkat…" placeholderTextColor={Colors.muted} maxLength={MAX_TEXT}
          accessibilityLabel="Pesan ke grup" returnKeyType="send" onSubmitEditing={send}
          style={[Type.body, { flex: 1, height: Layout.input, paddingHorizontal: Spacing.lg, paddingVertical: 0, color: Colors.text, borderRadius: Radius.full,
            backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }]} />
        <PressableScale accessibilityRole="button" accessibilityLabel="Kirim" onPress={send}
          style={{ width: Layout.input, height: Layout.input, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary }}>
          <Send size={IconSize.button} color={Colors.surface} />
        </PressableScale>
      </View>
    </View>
  );
}
