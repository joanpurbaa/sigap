import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { IconTile } from '@/components/ui/icon-tile';
import { StatusBadge } from '@/components/ui/status-badge';
import { type CategoryKey, type ChannelKey, Colors, Spacing, type StatusKey } from '@/constants/theme';

/** FigCraft SyncChannelRow. */
export function SyncChannelRow({ kind, title, desc, status, label }: { kind: ChannelKey | CategoryKey; title: string; desc: string; status: StatusKey; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
      <IconTile kind={kind} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="title" numberOfLines={1}>{title}</AppText>
        <AppText variant="caption" color={Colors.text2} numberOfLines={1}>{desc}</AppText>
      </View>
      <StatusBadge status={status} label={label} />
    </View>
  );
}
