import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Map, RadioTower, Siren, Tent, Users } from 'lucide-react-native';
import { useEffect } from 'react';

import { TabBar, type TabItems } from '@/components/ui/tab-bar';
import { Colors } from '@/constants/theme';
import { useOfficer } from '@/data/officer';
import { useRegionKeeper } from '@/features/map/region';

const TABS: TabItems = { index: { label: 'Peta', Icon: Map }, posko: { label: 'Posko', Icon: Tent }, keluarga: { label: 'Keluarga', Icon: Users },
  sync: { label: 'Sync', Icon: RadioTower }, darurat: { label: 'Darurat', Icon: Siren } };
let opened = false; // officer mode opens by itself once per app start; back returns to the map

export default function TabsLayout() {
  const { role } = useOfficer();
  useEffect(() => {
    if (opened) return;
    opened = true;
    if (role === 'petugas') router.push('/petugas');
  }, [role]);
  useRegionKeeper(); // offline map: home area + BMKG quake downloads
  return (
    <Tabs tabBar={(p) => <TabBar {...p} items={TABS} />} screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: Colors.canvas } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="posko" />
      <Tabs.Screen name="keluarga" />
      <Tabs.Screen name="sync" />
      <Tabs.Screen name="darurat" />
    </Tabs>
  );
}
