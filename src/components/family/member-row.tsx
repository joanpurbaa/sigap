import { CircleCheck, ClockAlert } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, IconSize, Radius, Spacing } from '@/constants/theme';

/** FigCraft MemberRow (/Joined, /Pending). Pending = no news since joining: grey avatar + warn text + clock (never colour alone). */
export function MemberRow({ name, desc, joined, pending, bordered }: { name: string; desc: string; joined?: boolean; pending?: boolean; bordered?: boolean }) {
  return (
    <View accessible accessibilityLabel={`${name}, ${desc}`} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: bordered ? 1 : 0, borderColor: Colors.border }}>
      <View style={{ width: 40, height: 40, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: pending ? Colors.subtle : Colors.brandBg }}>
        <AppText variant="captionB" color={pending ? Colors.muted : Colors.primary}>{name.slice(0, 1).toUpperCase()}</AppText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="title" numberOfLines={1}>{name}</AppText>
        <AppText variant="caption" color={pending ? Colors.warn : Colors.text2} numberOfLines={1}>{desc}</AppText>
      </View>
      {pending && <ClockAlert size={IconSize.button} color={Colors.warn} />}
      {joined && <CircleCheck size={IconSize.button} color={Colors.success} />}
    </View>
  );
}
