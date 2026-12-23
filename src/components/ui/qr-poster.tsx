import * as Brightness from 'expo-brightness';
import { useFocusEffect } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import QRCode from 'qrcode';
import { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/ui/app-text';
import { Colors, IconSize, Layout, Radius, Spacing } from '@/constants/theme';

/** One path of horizontal runs: a 100×100 code stays a single native node. */
function qrPath(value: string) {
  const { size, data } = QRCode.create(value, { errorCorrectionLevel: 'L' }).modules;
  let d = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const from = x;
      while (x < size && data[y * size + x]) x++;
      if (x > from) d += `M${from} ${y}h${x - from}v1h${from - x}z`;
    }
  }
  return { size, d };
}

/** FigCraft QRPoster(/KodeHP). Screen goes to full brightness while it is focused. */
export function QRPoster({ value, brand, title, desc, meta }: { value: string; brand: string; title: string; desc: string; meta: string }) {
  const { size, d } = useMemo(() => qrPath(value), [value]);
  useFocusEffect(useCallback(() => {
    Brightness.setBrightnessAsync(1).catch(() => {});
    return () => { Brightness.restoreSystemBrightnessAsync().catch(() => {}); };
  }, []));
  return (
    <View style={{ alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing.xxl, paddingHorizontal: Spacing.lg, borderRadius: Radius.xl, borderCurve: 'continuous',
      backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <ShieldCheck size={IconSize.inline} color={Colors.primary} />
        <AppText variant="overline" color={Colors.primary}>{brand}</AppText>
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={`Kode QR. ${title}`}>
        <Svg width={Layout.qr} height={Layout.qr} viewBox={`0 0 ${size} ${size}`}>
          <Path d={d} fill={Colors.text} />
        </Svg>
      </View>
      <View style={{ alignItems: 'center', gap: Spacing.xs }}>
        <AppText variant="h1" style={{ textAlign: 'center' }}>{title}</AppText>
        <AppText variant="body2" color={Colors.text2} style={{ textAlign: 'center' }}>{desc}</AppText>
      </View>
      <AppText variant="captionB" style={{ textAlign: 'center' }}>{meta}</AppText>
    </View>
  );
}
