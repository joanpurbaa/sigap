import type { LucideIcon } from 'lucide-react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Colors, Dark, IconSize, Layout, Radius, Spacing } from '@/constants/theme';

// FigCraft Button/<variant>. primary = the ONE Primary CTA per screen (DS §6.1).
// text/textOnDark = Button/Text(/OnDark): 44 tall, no fill, sits under a CTA.
// disabled (light) = Button/Primary/Disabled (DS §2.2): fill border + label text2, readable, not faded.
const variants = {
  primary: { bg: Colors.primary, fg: Colors.onPrimary, line: undefined },
  secondary: { bg: Colors.subtle, fg: Colors.primary, line: undefined },
  outline: { bg: Colors.surface, fg: Colors.text, line: Colors.border },
  danger: { bg: Colors.danger, fg: Colors.onPrimary, line: undefined },
  dangerOutline: { bg: Colors.surface, fg: Colors.danger, line: Colors.dangerLine },
  primaryDark: { bg: Dark.primaryFill, fg: Dark.primaryLabel, line: Dark.brand }, // survival mode (OLED)
  text: { bg: undefined, fg: Colors.primary, line: undefined },
  textOnDark: { bg: undefined, fg: Dark.quiet, line: undefined },
} as const;
export type ButtonVariant = keyof typeof variants;

export function Button({ label, Icon, variant = 'primary', disabled, onPress, style }: {
  label: string;
  Icon?: LucideIcon;
  variant?: ButtonVariant;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const text = variant === 'text' || variant === 'textOnDark';
  const flat = disabled && !text && variant !== 'primaryDark';
  const v = flat ? { bg: Colors.border, fg: Colors.text2, line: undefined } : variants[variant];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          height: text ? Layout.touch : Layout.button,
          paddingHorizontal: Spacing.xl,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: Spacing.sm,
          borderRadius: Radius.md,
          borderCurve: 'continuous',
          backgroundColor: v.bg,
          borderWidth: v.line ? 1 : 0,
          borderColor: v.line,
          opacity: disabled && !flat ? 0.4 : 1,
        },
        style,
      ]}>
      {Icon && <Icon size={text ? IconSize.chip : IconSize.button} color={variant === 'textOnDark' ? Dark.text2 : v.fg} />}
      <AppText variant="button" color={v.fg}>{label}</AppText>
    </PressableScale>
  );
}
