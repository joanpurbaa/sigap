import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { Layout, OnCamera } from '@/constants/theme';

// FigCraft ScanFrame/<state>: 4 rounded corner brackets 8 outside the window; Idle adds a sweeping scan line.
const COLOR = { idle: OnCamera.text, success: OnCamera.success, error: OnCamera.error };
export type ScanState = keyof typeof COLOR;

const ARM = 44, R = 32, W = 5;
const corners = [
  { top: 0, left: 0, borderTopWidth: W, borderLeftWidth: W, borderTopLeftRadius: R },
  { top: 0, right: 0, borderTopWidth: W, borderRightWidth: W, borderTopRightRadius: R },
  { bottom: 0, left: 0, borderBottomWidth: W, borderLeftWidth: W, borderBottomLeftRadius: R },
  { bottom: 0, right: 0, borderBottomWidth: W, borderRightWidth: W, borderBottomRightRadius: R },
];

export function ScanFrame({ state }: { state: ScanState }) {
  const n = Layout.scanWindow + 16;
  const y = useSharedValue(0);
  const shake = useSharedValue(0);
  useEffect(() => {
    if (state === 'idle') y.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1, true);
    if (state === 'error') shake.value = withSequence(...[10, -10, 6, -6, 0].map((v) => withTiming(v, { duration: 60 })));
  }, [state, y, shake]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: (y.value - 0.5) * (Layout.scanWindow - 48) }] }));
  const box = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ width: n, height: n, alignItems: 'center', justifyContent: 'center' }, box]}>
      {corners.map((c, i) => <View key={i} style={{ position: 'absolute', width: ARM, height: ARM, borderColor: COLOR[state], ...c }} />)}
      {state === 'idle' && (
        <Animated.View style={[{ width: Layout.scanWindow - 56, height: 2, borderRadius: 1, backgroundColor: OnCamera.success,
          boxShadow: `0 0 12px 2px ${OnCamera.success}CC` }, line]} />
      )}
    </Animated.View>
  );
}
