import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, Radius, Spacing } from '@/constants/theme';

/** FigCraft StepRow: numbered step in K1 "Cara kerja". */
export function StepRow({ n, text }: { n: number; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md }}>
      <View style={{ width: 28, height: 28, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.brandBg }}>
        <AppText variant="captionB" color={Colors.primary}>{n}</AppText>
      </View>
      <AppText variant="body2" style={{ flex: 1, paddingTop: 4 }}>{text}</AppText>
    </View>
  );
}
