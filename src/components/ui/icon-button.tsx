import type { LucideIcon } from 'lucide-react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Colors, IconSize, Layout, Radius, Shadow } from '@/constants/theme';

// FigCraft Button/Icon/* (52, radius 12, outlined), MapControl/* (48 round, floats over map), HeaderAction/* (44).
const shapes = {
  icon: { size: Layout.button, radius: Radius.md, line: Colors.border, shadow: undefined },
  map: { size: Layout.mapControl, radius: Radius.full, line: undefined, shadow: Shadow.float },
  header: { size: Layout.touch, radius: Radius.md, line: Colors.border, shadow: undefined }, // HeaderAction/* (K5)
} as const;

/** Icon-only: only for universal actions (DS §6.2), so `label` is required for screen readers. */
export function IconButton({ Icon, label, shape = 'icon', color = Colors.primary, onPress, style }: {
  Icon: LucideIcon;
  label: string;
  shape?: keyof typeof shapes;
  color?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const s = shapes[shape];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        {
          width: s.size,
          height: s.size,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: s.radius,
          borderCurve: 'continuous',
          backgroundColor: Colors.surface,
          borderWidth: s.line ? 1 : 0,
          borderColor: s.line,
          boxShadow: s.shadow,
        },
        style,
      ]}>
      <Icon size={IconSize.tile} color={color} />
    </PressableScale>
  );
}
