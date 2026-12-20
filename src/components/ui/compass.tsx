import { Navigation } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Colors, Dark, Motion } from '@/constants/theme';

// FigCraft CompassIndicator/Large (light, 220) and /Small (dark, 72). Not a button.
// `bearing` = direction to the target relative to where the phone points; the arrow turns, "U" stays on top.
const sizes = {
  large: { d: 220, ring: Colors.muted, fill: Colors.surface, ink: Colors.text, arrow: Colors.primary, stroke: 3 },
  small: { d: 72, ring: Dark.line, fill: undefined, ink: Dark.text, arrow: Colors.accent, stroke: 2 },
};

export function Compass({ bearing, size = 'large' }: { bearing: number; size?: keyof typeof sizes }) {
  const s = sizes[size];
  const icon = Math.round(s.d * 0.39);
  // unwrap so 350° → 10° turns 20° clockwise instead of 340° back; lucide navigation already points NE (45°)
  const rot = useSharedValue(bearing);
  useEffect(() => {
    const cur = rot.get();
    rot.set(withSpring(cur + (((bearing - cur) % 360) + 540) % 360 - 180, Motion.spring));
  }, [bearing, rot]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.get() - 45}deg` }] }));
  const big = size === 'large';
  return (
    <View accessibilityRole="image" accessibilityLabel={`Arah tujuan ${Math.round(bearing)} derajat`}
      style={{ width: s.d, height: s.d, borderRadius: s.d / 2, borderWidth: s.stroke, borderStyle: 'dashed', borderColor: s.ring,
        backgroundColor: s.fill, alignItems: 'center', justifyContent: 'center' }}>
      <AppText variant={big ? 'captionB' : 'overline'} color={s.ink} style={{ position: 'absolute', top: big ? 10 : 4 }}>U</AppText>
      {big && <>
        <AppText variant="caption" color={Colors.text2} style={{ position: 'absolute', right: 12 }}>T</AppText>
        <AppText variant="caption" color={Colors.text2} style={{ position: 'absolute', bottom: 10 }}>S</AppText>
        <AppText variant="caption" color={Colors.text2} style={{ position: 'absolute', left: 12 }}>B</AppText>
      </>}
      <Animated.View style={spin}>
        <Navigation size={icon} color={s.arrow} fill={s.arrow} />
      </Animated.View>
    </View>
  );
}
