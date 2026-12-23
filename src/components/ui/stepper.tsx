import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { Colors, Layout, Radius, Spacing, Type } from '@/constants/theme';

/** FigCraft Stepper: − value +. The value is typeable, tapping 268 times is not an option. */
export function Stepper({ label, value, note, onChange }: { label: string; value: number; note: string; onChange: (v: number) => void }) {
  const put = (v: number) => onChange(Math.min(99_999, Math.max(0, v)));
  const btn = (Icon: LucideIcon, by: number) => <IconButton Icon={Icon} label={`${label}: ${by > 0 ? 'tambah' : 'kurangi'} satu`} onPress={() => put(value + by)} />;
  return (
    <View style={{ gap: Spacing.sm }}>
      <AppText variant="captionB" color={Colors.text2}>{label}</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, backgroundColor: Colors.subtle }}>
        {btn(Minus, -1)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <TextInput value={String(value)} onChangeText={(t) => put(Number(t.replace(/\D/g, '')))} keyboardType="number-pad" maxLength={5} selectTextOnFocus
            accessibilityLabel={label} style={[Type.display, { alignSelf: 'stretch', minHeight: Layout.touch, padding: 0, textAlign: 'center', color: Colors.text }]} />
          <AppText variant="caption" color={Colors.text2} style={{ textAlign: 'center' }}>{note}</AppText>
        </View>
        {btn(Plus, 1)}
      </View>
    </View>
  );
}
