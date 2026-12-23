import { router } from 'expo-router';
import { Check, CircleCheckBig, CloudOff, MapPin, RotateCw, ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Card } from '@/components/ui/screen';
import { Colors, IconSize, Layout, Motion, Radius, Spacing } from '@/constants/theme';
import { BUNDLED_PACKAGE } from '@/data/bundled-package';
import { finishOnboarding } from '@/data/store';
import type { LngLat } from '@/data/types';
import { COVERAGE_CENTER, locateOnce, useOutsideArea } from '@/features/location';
import { prepareBasemap } from '@/features/map/basemap';
import { ensureArea, HOME_KM, homeArea, useRegion } from '@/features/map/region';
import { verifyPackage } from '@/features/verify';

type Step = { label: string; done: boolean };

// 00 — Onboarding · Siap Offline. Each checklist line flips only after the real step ran.
export default function Onboarding() {
  const { top, bottom } = useSafeAreaInsets();
  const [steps, setSteps] = useState<Step[]>([
    { label: `Peta ${HOME_KM} km sekitar rumah`, done: false },
    { label: 'Kunci publik BPBD tertanam', done: false },
    { label: 'Memeriksa paket resmi…', done: false },
  ]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [home, setHome] = useState<{ at: LngLat; gps: boolean }>();
  const { progress } = useRegion();
  const outside = useOutsideArea();
  const mark = (i: number, label?: string) => setSteps((s) => s.map((x, j) => (j === i ? { label: label ?? x.label, done: true } : x)));

  useEffect(() => {
    (async () => {
      // ponytail: outside Bandung / no GPS permission = city centre; a manual pin picker replaces this if warga need another spot
      const at = await locateOnce().catch(() => null);
      setHome({ at: at ?? COVERAGE_CENTER, gps: !!at });
      await prepareBasemap();
      mark(1);
      const r = verifyPackage(BUNDLED_PACKAGE); // same gate as QR/mesh; a broken build must not show data
      if (!r.ok) throw new Error('package');
      mark(2, `${r.value.pkg.points.length} titik resmi · paket #${r.value.pkg.id}`);
      await ensureArea(homeArea(at ?? COVERAGE_CENTER)); // needs signal once; resumes where a cut-off try stopped
      mark(0, `Peta ${HOME_KM} km sekitar rumah tersimpan`);
    })().catch(() => setFailed(true));
  }, [attempt]);

  const done = steps.filter((s) => s.done).length;
  const ready = done === steps.length;
  const mapRatio = steps[0].done ? 1 : progress ? progress.bytes / Math.max(1, progress.total) : 0;
  const ratio = (done - (steps[0].done ? 1 : 0) + mapRatio) / steps.length;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.canvas }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + Spacing.lg, paddingHorizontal: Layout.screenMargin, gap: Spacing.xxl }}>
        <Animated.View entering={FadeIn} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={22} color={Colors.onPrimary} />
          </View>
          <AppText variant="h2" color={Colors.primary}>Sigap</AppText>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(Motion.stagger * 2).duration(Motion.slow)} style={{ gap: Spacing.sm }}>
          <AppText variant="overline" color={Colors.muted}>Langkah 3 dari 3</AppText>
          <AppText variant="display" accessibilityRole="header">{failed ? (steps[2].done ? 'Titik bantuan siap, peta menyusul' : 'Data belum siap') : 'Peta kamu siap dipakai tanpa sinyal'}</AppText>
          <AppText color={Colors.text2}>Saat sinyal putus, titik bantuan resmi BPBD tetap bisa dibuka dari HP ini.</AppText>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(Motion.stagger * 4)} style={{ gap: 6 }}>
          <AppText variant="captionB" color={Colors.text2}>Lokasi rumah</AppText>
          <View style={{ height: Layout.input, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: 14, borderRadius: Radius.md,
            backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }}>
            <MapPin size={IconSize.button} color={Colors.muted} />
            <AppText style={{ flex: 1 }} numberOfLines={1} variant={home?.gps && !outside ? 'mono' : 'body'}>
              {!home ? 'Mencari GPS…' : home.gps && !outside ? `${home.at[1].toFixed(4)}, ${home.at[0].toFixed(4)}` : 'Kota Bandung · pusat kota'}
            </AppText>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(Motion.stagger * 6)}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
              <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: failed ? Colors.dangerBg : Colors.successBg, alignItems: 'center', justifyContent: 'center' }}>
                {ready ? <Animated.View entering={ZoomIn.springify()}><CircleCheckBig size={24} color={Colors.success} /></Animated.View>
                  : <CloudOff size={24} color={failed ? Colors.danger : Colors.muted} />}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="title">{failed ? 'Gagal menyiapkan data' : ready ? 'Siap offline' : 'Menyiapkan…'}</AppText>
                <AppText variant="caption" color={Colors.text2} numberOfLines={1}>
                  {failed ? (steps[2].done ? 'Peta diunduh nanti saat ada sinyal' : 'Butuh sinyal sekali untuk unduh peta')
                    : `Sekitar rumah · radius ${HOME_KM} km${progress ? ` · ${(progress.total / 1e6).toFixed(0)} MB` : ''}`}
                </AppText>
              </View>
            </View>
            <View style={{ gap: Spacing.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText variant="caption" color={Colors.text2}>Terunduh</AppText>
                <AppText variant="captionB" color={Colors.success}>{Math.round(ratio * 100)}%</AppText>
              </View>
              <ProgressBar ratio={ratio} />
            </View>
            <View style={{ gap: 10 }}>
              {steps.map((s) => (
                <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, opacity: s.done ? 1 : 0.4 }}>
                  {s.done ? <Animated.View entering={ZoomIn}><Check size={IconSize.inline} color={Colors.success} /></Animated.View> : <View style={{ width: IconSize.inline }} />}
                  <AppText variant="body2">{s.label}</AppText>
                </View>
              ))}
            </View>
          </Card>
        </Animated.View>
      </ScrollView>
      <View style={{ gap: Spacing.xs, paddingHorizontal: Layout.screenMargin, paddingTop: Spacing.md, paddingBottom: bottom + Spacing.lg }}>
        {failed
          ? (
            <>
              <Button label="Coba Lagi" Icon={RotateCw} onPress={() => { setFailed(false); setAttempt((n) => n + 1); }} />
              {steps[1].done && steps[2].done && (
                <Button label="Lanjut tanpa peta dulu" variant="text" onPress={() => { finishOnboarding(); router.replace('/'); }} />
              )}
            </>
          )
          : <Button label="Mulai Pakai Sigap" Icon={CloudOff} disabled={!ready} onPress={() => { finishOnboarding(); router.replace('/'); }} />}
      </View>
    </View>
  );
}
