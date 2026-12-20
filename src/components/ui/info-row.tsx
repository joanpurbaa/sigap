import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, IconSize, Radius, Spacing } from '@/constants/theme';

/** FigCraft InfoRow + InfoIcon (40, subtle). */
export function InfoRow({ Icon, label, value }: { Icon: LucideIcon; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.md }}>
      <View style={{ width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={IconSize.button} color={Colors.text2} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="caption" color={Colors.text2}>{label}</AppText>
        <AppText>{value}</AppText>
      </View>
    </View>
  );
}
