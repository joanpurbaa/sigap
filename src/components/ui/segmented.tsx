import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Colors, Layout, Radius, Spacing, Status } from '@/constants/theme';
import type { PointStatus } from '@/data/types';

const OPTS: { key: PointStatus; label: string }[] = [
  { key: 'tersedia', label: 'Tersedia' }, { key: 'terbatas', label: 'Hampir penuh' }, { key: 'penuh', label: 'Penuh' },
];

/** FigCraft Segmented/Status/<active>: active = white segment + dot + status colour (not colour alone). */
export function SegmentedStatus({ label, value, onChange }: { label: string; value: PointStatus; onChange: (v: PointStatus) => void }) {
  return (
    <View style={{ gap: Spacing.sm }}>
      <AppText variant="captionB" color={Colors.text2}>{label}</AppText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: Spacing.xs, padding: Spacing.xs, borderRadius: Radius.md, backgroundColor: Colors.subtle }}>
        {OPTS.map((o) => {
          const on = o.key === value;
          return (
            <PressableScale key={o.key} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o.label} onPress={() => onChange(o.key)}
              style={{ flex: 1, minHeight: Layout.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 9,
                borderWidth: 1, borderColor: on ? Colors.border : Colors.subtle, backgroundColor: on ? Colors.surface : Colors.subtle }}>
              {on && <View style={{ width: 8, height: 8, borderRadius: Radius.full, backgroundColor: Status[o.key].fg }} />}
              <AppText variant="captionB" color={on ? Status[o.key].fg : Colors.text2}>{o.label}</AppText>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
