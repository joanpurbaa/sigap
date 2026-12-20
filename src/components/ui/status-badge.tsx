import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { alpha, IconSize, Radius, Spacing, Status, StatusDark, type StatusKey } from '@/constants/theme';

const pill = {
  flexDirection: 'row',
  alignSelf: 'flex-start',
  alignItems: 'center',
  paddingLeft: Spacing.sm,
  paddingRight: 10,
  borderRadius: Radius.full,
} as const;

/** FigCraft StatusBadge/<key>. `label` overrides the default text (e.g. "Aktif", "Menunggu"). */
export function StatusBadge({ status, label }: { status: StatusKey; label?: string }) {
  const s = Status[status];
  return (
    <View style={[pill, { height: 26, gap: Spacing.xs, backgroundColor: s.bg }]}>
      <s.Icon size={IconSize.badge} color={s.fg} />
      <AppText variant="badge" color={s.fg}>{label ?? s.label}</AppText>
    </View>
  );
}

/** FigCraft StatusBadge/Dark/<key> (survival mode): dot + short label. */
export function StatusBadgeDark({ status, label }: { status: keyof typeof StatusDark; label?: string }) {
  const s = StatusDark[status];
  return (
    <View style={[pill, { height: 24, gap: 6, backgroundColor: alpha(s.fg, '1F') }]}>
      <View style={{ width: 6, height: 6, borderRadius: Radius.full, backgroundColor: s.fg }} />
      <AppText variant="badge" color={s.fg}>{label ?? s.label}</AppText>
    </View>
  );
}
