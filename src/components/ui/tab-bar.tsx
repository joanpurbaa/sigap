import type { BottomTabBarProps } from 'expo-router/js-tabs';
import * as Haptics from 'expo-haptics';
import { Map, RadioTower, Siren, Tent, Users } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Colors, IconSize, Layout, Motion, Radius, Spacing } from '@/constants/theme';

// FigCraft BottomTabBar/<active>: 5 tabs, active = brandBg pill behind the icon.
const TABS = { index: { label: 'Peta', Icon: Map }, posko: { label: 'Posko', Icon: Tent }, keluarga: { label: 'Keluarga', Icon: Users }, sync: { label: 'Sync', Icon: RadioTower }, darurat: { label: 'Darurat', Icon: Siren } };

function Tab({ name, on, onPress }: { name: keyof typeof TABS; on: boolean; onPress: () => void }) {
  const { label, Icon } = TABS[name];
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

export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: Spacing.sm, paddingBottom: insets.bottom, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border }}>
      {state.routes.map((r, i) => (
        <Tab key={r.key} name={r.name as keyof typeof TABS} on={state.index === i} onPress={() => {
          if (state.index !== i) Haptics.selectionAsync();
          navigateToTab(r.key);
        }} />
      ))}
    </View>
  );
}
