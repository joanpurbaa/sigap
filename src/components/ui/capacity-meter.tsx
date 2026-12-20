import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Colors, Radius, Spacing } from '@/constants/theme';

/** "Kapasitas terisi  120 / 300 orang" + bar. `boxed` = FigCraft CapacityMeter (07), else the FacilityCard row (01). */
export function CapacityMeter({ cap: [filled, total], boxed }: { cap: [number, number]; boxed?: boolean }) {
  const left = Math.max(0, total - filled);
  return (
    <View style={[{ gap: Spacing.sm }, boxed && { backgroundColor: Colors.subtle, borderRadius: Radius.lg, padding: Spacing.lg }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="caption" color={Colors.text2}>Kapasitas terisi</AppText>
        <AppText variant="captionB">{filled} / {total} orang</AppText>
      </View>
      <ProgressBar ratio={filled / total} track={boxed ? Colors.track : Colors.border} />
      {boxed && (
        <AppText variant="captionB" color={left ? Colors.success : Colors.danger}>
          {left ? `Masih muat ${left} orang` : 'Penuh, cari posko lain'}
        </AppText>
      )}
    </View>
  );
}
