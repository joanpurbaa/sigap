import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, IconSize, Radius } from '@/constants/theme';

/** FigCraft note row (K1–K4): 18 icon + caption. `boxed` = infoBg card (rules / distance hint), else a plain status line. */
export function InfoBox({ Icon, text, color = Colors.info, boxed }: { Icon: LucideIcon; text: string; color?: string; boxed?: boolean }) {
  return (
    <View accessibilityLiveRegion="polite" style={[{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
      boxed && { padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.infoBg }]}>
      <Icon size={IconSize.chip} color={color} />
      <AppText variant="caption" color={Colors.text2} style={{ flex: 1 }}>{text}</AppText>
    </View>
  );
}
