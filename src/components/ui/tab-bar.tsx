import type { BottomTabBarProps } from 'expo-router/js-tabs';
import * as Haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Colors, IconSize, Layout, Motion, Radius, Spacing } from '@/constants/theme';

/** Route name → tab. */
export type TabItems = Record<string, { label: string; Icon: LucideIcon }>;

function Tab({ label, Icon, on, onPress }: TabItems[string] & { on: boolean; onPress: () => void }) {
  const col = on ? Colors.primary : Colors.text2;
  const pill = useAnimatedStyle(() => ({ transform: [{ scaleX: withSpring(on ? 1 : 0.4, Motion.spring) }], opacity: withSpring(on ? 1 : 0) }));
  return (
    <PressableScale accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={onPress}
      style={{ flex: 1, alignItems: 'center', gap: Spacing.xs, paddingTop: Spacing.sm, minHeight: Layout.tabBar }}>
      <View style={{ width: 56, height: 30, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', inset: 0, borderRadius: Radius.full, backgroundColor: Colors.brandBg }, pill]} />
        <Icon size={IconSize.tile} color={col} />
      </View>
      <AppText variant="tab" color={col}>{label}</AppText>
    </PressableScale>
  );
}

/** FigCraft BottomTabBar/<active> (warga) and AdminTabBar/<active> (petugas): active = brandBg pill behind the icon. */
export function TabBar({ items, state, navigateToTab, insets }: BottomTabBarProps & { items: TabItems }) {
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: Spacing.sm, paddingBottom: insets.bottom, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border }}>
      {state.routes.map((r, i) => (
        <Tab key={r.key} {...items[r.name]} on={state.index === i} onPress={() => {
          if (state.index !== i) Haptics.selectionAsync();
          navigateToTab(r.key);
        }} />
      ))}
    </View>
  );
}
