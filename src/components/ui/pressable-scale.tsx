import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

const APressable = Animated.createAnimatedComponent(Pressable);

/** Every tappable surface: springs to 0.96 while held. Style is static (no pressed callback). */
export function PressableScale({ style, onPressIn, onPressOut, ...props }: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      {...props}
      onPressIn={(e) => {
        s.set(withSpring(0.96, Motion.spring));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withSpring(1, Motion.spring));
        onPressOut?.(e);
      }}
      style={[style, anim]}
    />
  );
}
