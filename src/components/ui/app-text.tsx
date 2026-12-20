import { Text, type TextProps } from 'react-native';

import { Colors, Type, type TypeVariant } from '@/constants/theme';

/** All app text goes through here so no screen touches fontSize/fontFamily. */
export function AppText({ variant = 'body', color = Colors.text, style, ...props }: TextProps & {
  variant?: TypeVariant;
  color?: string;
}) {
  return <Text style={[Type[variant], { color }, style]} {...props} />;
}
