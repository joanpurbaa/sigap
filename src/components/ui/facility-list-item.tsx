import { ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { IconTile } from '@/components/ui/icon-tile';
import { PressableScale } from '@/components/ui/pressable-scale';
import { StatusBadge, StatusBadgeDark } from '@/components/ui/status-badge';
import { Category, Colors, Dark, IconSize, Radius, Spacing } from '@/constants/theme';
import type { Point } from '@/data/types';

/** FigCraft FacilityListItem (+ /Dark for survival mode). No `meta` = category overline above the name. */
export function FacilityListItem({ point, meta, dark, onPress }: { point: Point; meta?: string; dark?: boolean; onPress?: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={`${point.name}, ${meta ?? Category[point.cat].label}`} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.lg,
        borderCurve: 'continuous', backgroundColor: dark ? Dark.surface : Colors.surface }}>
      <IconTile kind={point.cat} dark={dark} />
      <View style={{ flex: 1, gap: Spacing.xs }}>
        {!meta && <AppText variant="overline" color={Category[point.cat].fg}>{Category[point.cat].label}</AppText>}
        <AppText variant="title" numberOfLines={dark ? 1 : 2} color={dark ? Dark.text : Colors.text}>{dark ? point.short : point.name}</AppText>
        {meta && <AppText variant="caption" numberOfLines={1} color={dark ? Dark.text2 : Colors.text2}>{meta}</AppText>}
        {dark ? (point.status !== 'tersedia' && <StatusBadgeDark status={point.status} />)
          : point.cat !== 'bahaya' && <StatusBadge status={point.status} label={point.statusLabel} />}
      </View>
      {!dark && <ChevronRight size={IconSize.button} color={Colors.muted} />}
    </PressableScale>
  );
}
