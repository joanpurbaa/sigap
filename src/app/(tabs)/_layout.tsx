import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/ui/tab-bar';
import { Colors } from '@/constants/theme';
import { useRegionKeeper } from '@/features/map/region';

export default function TabsLayout() {
  useRegionKeeper(); // offline map: home area + BMKG quake downloads
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: Colors.canvas } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="posko" />
      <Tabs.Screen name="keluarga" />
      <Tabs.Screen name="sync" />
      <Tabs.Screen name="darurat" />
    </Tabs>
  );
}
