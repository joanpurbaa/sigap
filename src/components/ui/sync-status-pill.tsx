import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, Radius, Spacing } from '@/constants/theme';

/** FigCraft SyncStatusPill: offline/mesh state, e.g. "Siap offline · 4 mnt lalu". */
export function SyncStatusPill({ label }: { label: string }) {
  return (
    <View style={{
      height: 32,
      flexDirection: 'row',
      alignSelf: 'flex-start',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingLeft: Spacing.md,
      paddingRight: 14,
      borderRadius: Radius.full,
      backgroundColor: Colors.successBg,
    }}>
      <View style={{ width: 8, height: 8, borderRadius: Radius.full, backgroundColor: Colors.success }} />
      <AppText variant="badge" color={Colors.success}>{label}</AppText>
    </View>
  );
}
