import { BadgeCheck } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, IconSize, Spacing } from '@/constants/theme';

/** FigCraft PageHeader: h1 title + badge-check subtitle (official-source cue). `official={false}` for non-BPBD screens (Keluarga K1). */
export function PageHeader({ title, subtitle, official = true }: { title: string; subtitle: string; official?: boolean }) {
  return (
    <View style={{ gap: Spacing.xs }}>
      <AppText variant="h1" accessibilityRole="header">{title}</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {official && <BadgeCheck size={IconSize.inline} color={Colors.info} />}
        <AppText variant="caption" color={Colors.text2} style={{ flex: 1 }}>{subtitle}</AppText>
      </View>
    </View>
  );
}
