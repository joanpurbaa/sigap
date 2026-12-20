import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Layout, Spacing } from '@/constants/theme';

/** Tab/page body: canvas bg, top inset + 8, side margin 16 (DS §5.1). `footer` = fixed dock above the tab bar. */
export function Screen({ children, gap = Spacing.lg, scroll = true, footer, bg = Colors.canvas, style }: {
  children: ReactNode;
  gap?: number;
  scroll?: boolean;
  footer?: ReactNode;
  bg?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { top } = useSafeAreaInsets();
  const body = { paddingTop: top + Spacing.sm, paddingHorizontal: Layout.screenMargin, gap, paddingBottom: Spacing.xxl };
  return (
    <View style={[{ flex: 1, backgroundColor: bg }, style]}>
      {scroll ? (
        <ScrollView contentContainerStyle={body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[body, { flex: 1 }]}>{children}</View>
      )}
      {footer && <View style={{ paddingHorizontal: Layout.screenMargin, paddingBottom: Spacing.lg }}>{footer}</View>}
    </View>
  );
}

/** White rounded block (cards on canvas). */
export function Card({ children, gap = Spacing.lg, padding = Spacing.xl, style }: {
  children: ReactNode;
  gap?: number;
  padding?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[{ backgroundColor: Colors.surface, borderRadius: 20, borderCurve: 'continuous', padding, gap }, style]}>{children}</View>;
}
