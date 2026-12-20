import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Colors, IconSize, Layout, Spacing } from '@/constants/theme';

/** FigCraft NavHeader: back 44 + h2 title, 56 tall under the status bar. Pushed flow steps only. */
export function NavHeader({ title, onBack = () => router.back() }: { title: string; onBack?: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: top, paddingLeft: 6, paddingRight: Spacing.lg, height: top + 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
      <PressableScale accessibilityRole="button" accessibilityLabel="Kembali" onPress={onBack}
        style={{ width: Layout.touch, height: Layout.touch, alignItems: 'center', justifyContent: 'center' }}>
        <ArrowLeft size={IconSize.nav} color={Colors.text} />
      </PressableScale>
      <AppText variant="h2" accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>{title}</AppText>
    </View>
  );
}

/** Pushed flow step (K2–K4): NavHeader, scrolling body, CTA docked at the bottom safe area and lifted by the keyboard. */
export function FlowScreen({ title, onBack, footer, children }: { title: string; onBack?: () => void; footer: ReactNode; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: Colors.canvas }}>
      <NavHeader title={title} onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: Spacing.xl, paddingTop: Spacing.sm, paddingHorizontal: Layout.screenMargin, paddingBottom: Spacing.xxl }}>
        {children}
      </ScrollView>
      <View style={{ gap: Spacing.sm, paddingHorizontal: Layout.screenMargin, paddingBottom: bottom + Spacing.lg, paddingTop: Spacing.sm }}>{footer}</View>
    </KeyboardAvoidingView>
  );
}
