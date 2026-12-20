import { View } from 'react-native';

import { alpha, Category, type CategoryKey, Channel, type ChannelKey, Dark, IconSize, Layout, Radius } from '@/constants/theme';

// build DCATS: survival list only shows these four; others fall back to light fg.
const darkFg: Partial<Record<CategoryKey, string>> = { pengungsian: Dark.primaryLabel, air: Dark.info, medis: Dark.danger, cas: Dark.warn };

/** FigCraft IconTile/<kategori|Mesh|SMS|QR|Aman> and IconTile/Dark/<kategori> (fill = hue @ 14%). */
export function IconTile({ kind, dark }: { kind: CategoryKey | ChannelKey; dark?: boolean }) {
  const t = kind in Category ? Category[kind as CategoryKey] : Channel[kind as ChannelKey];
  const fg = (dark && darkFg[kind as CategoryKey]) || t.fg;
  return (
    <View style={{
      width: Layout.iconTile,
      height: Layout.iconTile,
      borderRadius: Radius.md,
      borderCurve: 'continuous',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? alpha(fg, '24') : t.bg,
    }}>
      <t.Icon size={IconSize.tile} color={fg} />
    </View>
  );
}
