import { CircleAlert, type LucideIcon, RotateCcw, ShieldCheck, ShieldX } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { SheetHandle } from '@/components/ui/sheet-handle';
import { Colors, IconSize, Motion, Radius, Shadow, Spacing } from '@/constants/theme';

type Action = { label: string; Icon?: LucideIcon; onPress: () => void };

/** FigCraft ScanResultSheet/<Valid|Ditolak|Petugas>: verdict head, one detail box (`children`), CTA + text action. */
export function ScanResultSheet({ ok, overline, title, desc, children, primary, secondary }: {
  ok: boolean;
  overline: string;
  title: string;
  desc: string;
  children: ReactNode;
  primary: Action;
  secondary: Action;
}) {
  const { bottom } = useSafeAreaInsets();
  const [fg, bg, Icon] = ok ? [Colors.success, Colors.successBg, ShieldCheck] : [Colors.danger, Colors.dangerBg, ShieldX];
  return (
    <Animated.View entering={SlideInDown.springify().damping(20)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: bottom + Spacing.sm,
      backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, boxShadow: Shadow.sheet }}>
      <SheetHandle />
      <View style={{ gap: Spacing.xl, paddingHorizontal: Spacing.xl, paddingTop: Spacing.xs }} accessibilityLiveRegion="assertive">
        <View style={{ flexDirection: 'row', gap: Spacing.lg }}>
          <Animated.View entering={ZoomIn.delay(Motion.base).springify().damping(10)} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={28} color={fg} />
          </Animated.View>
          <View style={{ flex: 1, gap: Spacing.xs }}>
            <AppText variant="overline" color={fg}>{overline}</AppText>
            <AppText variant="h1">{title}</AppText>
            <AppText variant="caption" color={Colors.text2}>{desc}</AppText>
          </View>
        </View>
        {children}
        <View style={{ gap: Spacing.xs }}>
          <Button {...primary} />
          <Button {...secondary} variant="text" />
        </View>
      </View>
    </Animated.View>
  );
}

const box = { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 88, padding: Spacing.lg, borderRadius: Radius.lg } as const;

/** Icon + bold line + caption inside a result sheet. */
export function ResultNote({ Icon = CircleAlert, title, desc, warn }: { Icon?: LucideIcon; title: string; desc: string; warn?: boolean }) {
  return (
    <View style={[box, { backgroundColor: warn ? Colors.warnBg : Colors.subtle }]}>
      <Icon size={IconSize.button} color={warn ? Colors.warn : Colors.primary} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="captionB">{title}</AppText>
        <AppText variant="caption" color={Colors.text2}>{desc}</AppText>
      </View>
    </View>
  );
}

function Stat({ v, label, color = Colors.text }: { v: string; label: string; color?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <AppText variant="h1" color={color}>{v}</AppText>
      <AppText variant="caption" color={Colors.text2}>{label}</AppText>
    </View>
  );
}
/** What a scan changes on the map. */
export function ResultStats({ fresh, upd, zones }: { fresh: number; upd: number; zones: number }) {
  return (
    <View style={[box, { backgroundColor: Colors.subtle }]}>
      <Stat v={`+${fresh}`} label="Titik baru" color={Colors.success} />
      <Stat v={`${upd}`} label="Diperbarui" />
      <Stat v={`${zones}`} label="Zona bahaya" color={Colors.danger} />
    </View>
  );
}

/** Rejected scan (06): same warning everywhere, `title`/`why` say what was wrong. */
export function RejectedSheet({ overline = 'Ditolak · tanda tangan tidak sah', title = 'QR ini bukan dari BPBD', desc, note, onRetry, secondary }: {
  overline?: string;
  title?: string;
  desc: string;
  note: { title: string; desc: string };
  onRetry: () => void;
  secondary: Action;
}) {
  return (
    <ScanResultSheet ok={false} overline={overline} title={title} desc={desc} primary={{ label: 'Scan Ulang', Icon: RotateCcw, onPress: onRetry }} secondary={secondary}>
      <ResultNote warn {...note} />
    </ScanResultSheet>
  );
}
