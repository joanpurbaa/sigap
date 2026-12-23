import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Flashlight, FlashlightOff, KeyRound, ScanLine, X } from 'lucide-react-native';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScanFrame, type ScanState } from '@/components/scan/scan-frame';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Dark, IconSize, Layout, OnCamera, Radius, Spacing } from '@/constants/theme';

function Glass({ Icon, label, onPress }: { Icon: typeof X; label: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={{ width: Layout.touch, height: Layout.touch, borderRadius: Radius.full, backgroundColor: OnCamera.glass, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={22} color={OnCamera.text} />
    </PressableScale>
  );
}

/** Camera, scan window and copy shared by Scan QR Posko (04–06) and Scan QR Balasan (15–16).
 * `onData` fires once per scan; going back to `idle` re-arms it. `children` = result sheet. */
export function ScanCamera({ title, heading, sub, hint, trust, permission, state, onData, children }: {
  title: string;
  heading: string;
  sub: string;
  hint: string;
  trust: string;
  permission: string;
  state: ScanState;
  onData: (data: string) => void;
  children?: ReactNode;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [perm, ask] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const busy = useRef(false); // onBarcodeScanned fires many times per second
  const idle = state === 'idle';
  useEffect(() => { if (idle) busy.current = false; }, [idle]);

  const win = Layout.scanWindow;
  const wx = (width - win) / 2, wy = Math.round(height * 0.3);

  if (!perm) return <View style={{ flex: 1, backgroundColor: Dark.canvas }} />;
  if (!perm.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: Dark.canvas, justifyContent: 'center', padding: Layout.screenMargin, gap: Spacing.lg }}>
        <StatusBar style="light" />
        <AppText variant="h2" color={OnCamera.text}>Izinkan kamera untuk scan QR</AppText>
        <AppText variant="body2" color={OnCamera.text2}>{permission}</AppText>
        <Button label="Izinkan Kamera" variant="primaryDark" onPress={ask} />
        <Button label="Kembali" variant="textOnDark" onPress={() => router.back()} />
      </View>
    );
  }

  const scrim = { position: 'absolute', backgroundColor: OnCamera.scrim } as const;
  return (
    <View style={{ flex: 1, backgroundColor: Dark.canvas }}>
      <StatusBar style="light" />
      <CameraView style={{ flex: 1 }} facing="back" enableTorch={torch} active={idle} barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={idle ? ({ data }) => {
          if (busy.current) return;
          busy.current = true;
          onData(data);
        } : undefined} />
      {/* scrim around the window */}
      <View pointerEvents="none" style={[scrim, { top: 0, left: 0, right: 0, height: wy }]} />
      <View pointerEvents="none" style={[scrim, { top: wy + win, left: 0, right: 0, bottom: 0 }]} />
      <View pointerEvents="none" style={[scrim, { top: wy, left: 0, width: wx, height: win }]} />
      <View pointerEvents="none" style={[scrim, { top: wy, right: 0, width: wx, height: win }]} />
      {!idle && <Animated.View entering={FadeIn} pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: OnCamera.dim }} />}
      <View style={{ position: 'absolute', top: wy - 8, left: wx - 8 }}><ScanFrame state={state} /></View>

      <View style={{ position: 'absolute', top: top + Spacing.xs, left: 0, right: 0, paddingHorizontal: Layout.screenMargin, gap: Spacing.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Glass Icon={X} label="Tutup" onPress={() => router.back()} />
          <AppText variant="title" color={OnCamera.text}>{title}</AppText>
          <Glass Icon={torch ? FlashlightOff : Flashlight} label={torch ? 'Matikan senter' : 'Nyalakan senter'} onPress={() => setTorch(!torch)} />
        </View>
        {idle && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={{ alignItems: 'center', gap: Spacing.xs }}>
            <AppText variant="h2" color={OnCamera.text} style={{ textAlign: 'center' }}>{heading}</AppText>
            <AppText variant="caption" color={OnCamera.text2} style={{ textAlign: 'center' }}>{sub}</AppText>
          </Animated.View>
        )}
      </View>

      {idle && (
        <>
          <Animated.View entering={FadeIn.delay(300)} exiting={FadeOut} style={{ position: 'absolute', top: wy + win + Spacing.xxl, alignSelf: 'center', flexDirection: 'row',
            alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm, paddingLeft: Spacing.md, paddingRight: 14, borderRadius: Radius.full, backgroundColor: OnCamera.glass }}>
            <ScanLine size={IconSize.inline} color={OnCamera.text} />
            <AppText variant="captionB" color={OnCamera.text}>{hint}</AppText>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(400)} exiting={FadeOut} style={{ position: 'absolute', left: Layout.screenMargin, right: Layout.screenMargin, bottom: bottom + Spacing.lg,
            flexDirection: 'row', gap: Spacing.md, padding: 14, borderRadius: Radius.lg, backgroundColor: OnCamera.glass }}>
            <KeyRound size={IconSize.button} color={OnCamera.success} />
            <AppText variant="caption" color={OnCamera.text2} style={{ flex: 1 }}>{trust}</AppText>
          </Animated.View>
        </>
      )}
      {children}
    </View>
  );
}
