import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { alpha, Colors, Shadow } from '@/constants/theme';

/** FigCraft UserLocation: 88 accuracy halo (pulses) + 20 dot. */
export function UserDot() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 2000, easing: Easing.out(Easing.quad) }), -1, false);
  }, [t]);
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: 0.4 + t.value * 0.6 }], opacity: 1 - t.value * 0.7 }));
  return (
    <View style={{ width: 88, height: 88, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 88, height: 88, borderRadius: 44, backgroundColor: alpha(Colors.info, '24'),
        borderWidth: 1, borderColor: alpha(Colors.info, '40') }, halo]} />
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.info, borderWidth: 3, borderColor: Colors.surface, boxShadow: Shadow.float }} />
    </View>
  );
}
