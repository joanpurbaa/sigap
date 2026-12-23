import { CheckCheck, LifeBuoy, Route, ShieldCheck, Smartphone } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, IconSize, Layout, Radius, Spacing } from '@/constants/theme';
import type { Msg } from '@/data/family';
import { clock } from '@/features/clock';

// Delivery is always written out, never a tick alone (DS §7.28).
const DELIVERY = {
  sent: { label: 'Terkirim', Icon: CheckCheck, color: Colors.success },
  relay: { label: 'Estafet Mesh', Icon: Route, color: Colors.info },
  stored: { label: 'Tersimpan di HP', Icon: Smartphone, color: Colors.text2 },
} as const;
const STATUS = {
  aman: { over: 'Saya aman', Icon: ShieldCheck, fg: Colors.success, bg: Colors.successBg },
  bantuan: { over: 'Butuh bantuan', Icon: LifeBuoy, fg: Colors.danger, bg: Colors.dangerBg },
} as const;
const hhmm = (at: number) => clock(new Date(at).toISOString());

/** FigCraft FamilyChatBubble /Self /Other /Status/Aman /Status/Bantuan. */
export function FamilyChatBubble({ msg, self }: { msg: Msg; self: boolean }) {
  const d = DELIVERY[msg.delivery ?? 'stored'];
  if (msg.kind === 'aman' || msg.kind === 'bantuan') {
    const s = STATUS[msg.kind];
    return (
      <View style={{ alignSelf: self ? 'flex-end' : 'flex-start', width: 300, maxWidth: '86%', flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md,
        paddingVertical: Spacing.md, paddingHorizontal: 14, borderRadius: Radius.lg, backgroundColor: s.bg }}>
        <View style={{ width: 40, height: 40, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }}>
          <s.Icon size={IconSize.button} color={s.fg} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="overline" color={s.fg}>{`${self ? 'Kamu' : msg.name} · ${s.over}`}</AppText>
          {!!msg.text && <AppText variant="title">{msg.text}</AppText>}
          <AppText variant="caption" color={Colors.text2}>{self ? `${hhmm(msg.at)} · ${d.label}` : hhmm(msg.at)}</AppText>
        </View>
      </View>
    );
  }
  return (
    <View style={{ alignSelf: self ? 'flex-end' : 'flex-start', maxWidth: Layout.bubble, gap: Spacing.xs, paddingTop: 10, paddingBottom: Spacing.sm,
      paddingHorizontal: 14, borderRadius: Radius.lg, borderBottomRightRadius: self ? Spacing.xs : Radius.lg, borderBottomLeftRadius: self ? Radius.lg : Spacing.xs,
      backgroundColor: self ? Colors.brandBg : Colors.surface, borderWidth: self ? 0 : 1, borderColor: Colors.border }}>
      {!self && <AppText variant="captionB" color={Colors.primary}>{msg.name}</AppText>}
      <AppText>{msg.text}</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: Spacing.xs }}>
        {self && <d.Icon size={IconSize.badge} color={d.color} />}
        <AppText variant="caption" color={self ? d.color : Colors.text2}>{self ? `${hhmm(msg.at)} · ${d.label}` : hhmm(msg.at)}</AppText>
      </View>
    </View>
  );
}
