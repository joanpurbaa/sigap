import { TextInput, type TextInputProps, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, Layout, Radius, Type } from '@/constants/theme';

/** FigCraft FormField: captionB label + 48 outlined input. */
export function FormField({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="captionB" color={Colors.text2}>{label}</AppText>
      <TextInput placeholderTextColor={Colors.muted} accessibilityLabel={label} {...input}
        style={[Type.body, { height: Layout.input, paddingHorizontal: 14, paddingVertical: 0, color: Colors.text, backgroundColor: Colors.surface,
          borderRadius: Radius.md, borderCurve: 'continuous', borderWidth: 1, borderColor: Colors.border }]} />
    </View>
  );
}
