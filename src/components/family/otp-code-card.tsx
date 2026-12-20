import { BluetoothOff, BluetoothSearching, Hourglass } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Colors, IconSize, Layout, Radius, Spacing } from '@/constants/theme';

/** ms left until `until`, ticking every second. */
export function useCountdown(until = 0) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, until - now);
}
const mmss = (ms: number) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/** 6 digit boxes grouped 3+3 with a dash: easy to read aloud. `active` = index with caret (OtpInput). */
export function OtpDigits({ value, input, active }: { value: string; input?: boolean; active?: number }) {
  const box = (i: number) => (
    <View key={i} style={{ width: input ? Layout.otpInput : Layout.otpDigit.w, height: Layout.otpDigit.h, borderRadius: Radius.md,
      alignItems: 'center', justifyContent: 'center', backgroundColor: input ? Colors.surface : Colors.subtle,
      borderWidth: input ? (active === i ? 2 : 1) : 0, borderColor: active === i ? Colors.primary : Colors.border }}>
      {value[i] ? <AppText variant="otp">{value[i]}</AppText> : active === i && <View style={{ width: 2, height: 28, backgroundColor: Colors.primary }} />}
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2].map(box)}</View>
      <View style={{ width: 10, height: 2, borderRadius: Radius.full, backgroundColor: Colors.muted }} />
      <View style={{ flexDirection: 'row', gap: 6 }}>{[3, 4, 5].map(box)}</View>
    </View>
  );
}

/** FigCraft OtpCodeCard (K3/K3b/K6). `bordered` inside a sheet. */
export function OtpCodeCard({ otp, expiresAt, nearbyOn, bordered, onLongPress }: {
  otp: string;
  expiresAt: number;
  nearbyOn: boolean;
  bordered?: boolean;
  onLongPress?: () => void;
}) {
  const left = useCountdown(expiresAt);
  const Bt = nearbyOn ? BluetoothSearching : BluetoothOff;
  return (
    <Pressable onLongPress={onLongPress} accessibilityLabel={`Kode OTP grup ${otp.split('').join(' ')}`}
      style={{ gap: Spacing.lg, padding: Spacing.xl, alignItems: 'center', borderRadius: Radius.xl, backgroundColor: Colors.surface,
        borderWidth: bordered ? 1 : 0, borderColor: Colors.border }}>
      <AppText variant="overline" color={Colors.muted}>Kode OTP grup</AppText>
      <View style={{ opacity: left ? 1 : 0.4 }}><OtpDigits value={otp} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Hourglass size={IconSize.inline} color={left ? Colors.warn : Colors.danger} />
        <AppText variant="captionB" color={left ? Colors.warn : Colors.danger}>{left ? `Berlaku ${mmss(left)}` : 'Kode hangus'}</AppText>
        <AppText variant="caption" color={Colors.muted}>·</AppText>
        <Bt size={IconSize.inline} color={nearbyOn ? Colors.info : Colors.text2} />
        <AppText variant="captionB" color={nearbyOn ? Colors.info : Colors.text2}>{nearbyOn ? 'Nearby aktif' : 'Nearby mati'}</AppText>
      </View>
    </Pressable>
  );
}

/** FigCraft OtpInput (K4): one real numeric field (paste + SMS autofill work) drawn as 6 boxes. */
export function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(true);
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="captionB" color={Colors.text2}>Kode OTP dari pembuat grup</AppText>
      <View>
        <OtpDigits value={value} input active={focused && value.length < 6 ? value.length : undefined} />
        <TextInput value={value} onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6}
          textContentType="oneTimeCode" autoComplete="sms-otp" caretHidden accessibilityLabel="Kode OTP 6 digit"
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{ position: 'absolute', inset: 0, opacity: 0 }} />
      </View>
    </View>
  );
}
