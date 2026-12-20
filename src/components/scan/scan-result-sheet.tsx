import { CircleAlert, Map, RotateCcw, ShieldCheck, ShieldX } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { SheetHandle } from '@/components/ui/sheet-handle';
import { Colors, IconSize, Motion, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Verified } from '@/data/types';

const VIA = { qr: 'QR posko', mesh: 'Mesh', sms: 'SMS', bawaan: 'bawaan app' };

/** Counts what a package changes on the map. */
function stats({ pkg }: Verified) {
  const zones = pkg.points.filter((p) => p.cat === 'bahaya').length;
  const fresh = pkg.points.filter((p) => p.change === 'baru' && p.cat !== 'bahaya').length;
  return { fresh, upd: pkg.points.length - fresh - zones, zones, total: pkg.points.length + pkg.announcements.length };
}

function Stat({ v, label, color = Colors.text }: { v: string; label: string; color?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <AppText variant="h1" color={color}>{v}</AppText>
      <AppText variant="caption" color={Colors.text2}>{label}</AppText>
    </View>
  );
}

// FigCraft ScanResultSheet/Valid | /Ditolak. `result` undefined = rejected; `dup` = already had this package.
export function ScanResultSheet({ result, dup, onPrimary, onSecondary }: {
  result?: Verified;
  dup?: boolean;
  onPrimary: () => void;
  onSecondary: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const ok = !!result;
  const [fg, bg, Icon] = ok ? [Colors.success, Colors.successBg, ShieldCheck] : [Colors.danger, Colors.dangerBg, ShieldX];
  const s = result && stats(result);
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
            <AppText variant="overline" color={fg}>{ok ? `Terverifikasi · ${result.pkg.issuer}` : 'Ditolak · tanda tangan tidak sah'}</AppText>
            <AppText variant="h1">{ok ? (dup ? 'Paket sudah ada' : `${s!.total} perubahan diterima`) : 'QR ini bukan dari BPBD'}</AppText>
            <AppText variant="caption" color={Colors.text2}>
              {ok ? `Paket #${result.pkg.id} · diteruskan via ${VIA.qr}` : 'Tidak ada data yang masuk ke peta kamu.'}
            </AppText>
          </View>
        </View>
        {ok ? (
          <View style={{ flexDirection: 'row', gap: Spacing.md, height: 88, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.subtle }}>
            <Stat v={`+${s!.fresh}`} label="Titik baru" color={Colors.success} />
            <Stat v={`${s!.upd}`} label="Diperbarui" />
            <Stat v={`${s!.zones}`} label="Zona bahaya" color={Colors.danger} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, height: 88, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.warnBg }}>
            <CircleAlert size={IconSize.button} color={Colors.warn} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="captionB">Laporkan QR ini ke petugas posko</AppText>
              <AppText variant="caption" color={Colors.text2}>Peta tetap pakai data resmi terakhir.</AppText>
            </View>
          </View>
        )}
        <View style={{ gap: Spacing.xs }}>
          <Button label={ok ? 'Lihat Update di Peta' : 'Scan Ulang'} Icon={ok ? Map : RotateCcw} onPress={onPrimary} />
          <Button label={ok ? 'Scan QR lain' : 'Kembali ke Peta'} variant="text" onPress={onSecondary} />
        </View>
      </View>
    </Animated.View>
  );
}
