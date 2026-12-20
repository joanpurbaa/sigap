import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Category, Colors, Shadow, type CategoryKey } from '@/constants/theme';

// FigCraft MapPin/<cat> (42 head + tail) and MapPin/Selected (56 primary + name label).
// Hazard = solid red + white glyph so it never reads like the white Medis pin.
function Tail({ color }: { color: string }) {
  return <View style={{ width: 0, height: 0, marginTop: -2, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 8,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: color }} />;
}

export function MapPin({ cat, selected, label, delay = 0 }: { cat: CategoryKey; selected?: boolean; label?: string; delay?: number }) {
  const { Icon, fg, bg } = Category[cat];
  if (selected) {
    return (
      <Animated.View entering={ZoomIn.springify().damping(14)} style={{ alignItems: 'center' }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary, borderWidth: 3, borderColor: Colors.surface,
          alignItems: 'center', justifyContent: 'center', boxShadow: Shadow.float }}>
          <Icon size={26} color={Colors.onPrimary} />
        </View>
        <Tail color={Colors.primary} />
        {label && (
          <View style={{ marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: Colors.surface, boxShadow: Shadow.float }}>
            <AppText variant="badge" numberOfLines={1}>{label}</AppText>
          </View>
        )}
      </Animated.View>
    );
  }
  const hz = cat === 'bahaya';
  const shell = hz ? fg : Colors.surface;
  return (
    <Animated.View entering={ZoomIn.delay(delay).springify().damping(16)} style={{ alignItems: 'center' }}>
      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: shell, alignItems: 'center', justifyContent: 'center',
        borderWidth: hz ? 2 : 0, borderColor: Colors.surface, boxShadow: Shadow.float }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: hz ? fg : bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={18} color={hz ? Colors.onPrimary : fg} />
        </View>
      </View>
      <Tail color={shell} />
    </Animated.View>
  );
}
