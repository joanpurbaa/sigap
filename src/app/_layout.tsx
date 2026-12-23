import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Colors, Dark } from '@/constants/theme';
import { getFamily, loadFamily } from '@/data/family';
import { loadOfficer } from '@/data/officer';
import { loadState, useAppState } from '@/data/store';
import { ensureFamilyMesh } from '@/features/family-mesh';

SplashScreen.preventAutoHideAsync();
loadState(); // sync read + re-verify of stored packages, before the first frame
loadOfficer(); // role: officer certificate in SecureStore, else warga
loadFamily(); // W-10 group: separate file, never touches the BPBD state above

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  const { onboarded } = useAppState();

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);
  useEffect(() => {
    if (getFamily().group) ensureFamilyMesh(); // keep carrying family messages from app start, not only once the tab opens
  }, []);

  if (!loaded && !error) return null; // keep splash until Inter is ready (no FOUT)

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.canvas }, animation: 'fade_from_bottom' }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="posko/[id]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="navigasi/[id]" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal', animation: 'fade', contentStyle: { backgroundColor: Dark.canvas } }} />
          <Stack.Screen name="petugas" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="aktivasi/index" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="aktivasi/scan" options={{ presentation: 'fullScreenModal', animation: 'fade', contentStyle: { backgroundColor: Dark.canvas } }} />
          <Stack.Screen name="keluarga/buat" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="keluarga/kode" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="keluarga/gabung" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="hemat" options={{ animation: 'fade', contentStyle: { backgroundColor: Dark.canvas } }} />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}
