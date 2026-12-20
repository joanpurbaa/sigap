import { Search } from 'lucide-react-native';
import { TextInput, View } from 'react-native';

import { Colors, IconSize, Layout, Radius, Spacing, Type } from '@/constants/theme';

/** FigCraft SearchField: 48 tall, outlined. */
export function SearchField({ value, onChangeText, placeholder = 'Cari posko, jalan, atau kelurahan' }: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={{
      height: Layout.input, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.lg,
      borderRadius: Radius.md, borderCurve: 'continuous', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    }}>
      <Search size={IconSize.button} color={Colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.muted}
        returnKeyType="search"
        accessibilityLabel={placeholder}
        style={[Type.body, { flex: 1, color: Colors.text, paddingVertical: 0 }]}
      />
    </View>
  );
}
