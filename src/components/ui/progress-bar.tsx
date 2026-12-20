import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors, Motion, Radius } from '@/constants/theme';

/** 6px track + fill that grows to `ratio` (0..1). Used by FacilityCard, CapacityMeter, DownloadProgressCard. */
export function ProgressBar({ ratio, track = Colors.border, fill = Colors.secondary }: { ratio: number; track?: string; fill?: string }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.min(1, Math.max(0, ratio)), { duration: Motion.slow * 2, easing: Easing.out(Easing.cubic) });
  }, [ratio, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height: 6, borderRadius: Radius.full, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 6, borderRadius: Radius.full, backgroundColor: fill }, anim]} />
    </View>
  );
}
