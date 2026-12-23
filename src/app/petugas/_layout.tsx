import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { History, MapPinPlus, QrCode, Tent } from 'lucide-react-native';

import { TabBar, type TabItems } from '@/components/ui/tab-bar';
import { Colors } from '@/constants/theme';
import { useOfficer } from '@/data/officer';

const TABS: TabItems = { index: { label: 'Posko saya', Icon: Tent }, tambah: { label: 'Tambah', Icon: MapPinPlus }, qr: { label: 'QR', Icon: QrCode }, riwayat: { label: 'Riwayat', Icon: History } };

/** Officer mode gate: no valid certificate (never activated, expired, revoked) = back to activation. */
export default function OfficerLayout() {
  const { role } = useOfficer();
  if (role !== 'petugas') return <Redirect href="/aktivasi" />;
  return (
    <Tabs backBehavior="initialRoute" screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: Colors.canvas } }}
      tabBar={(p) => (p.state.routes[p.state.index].name === 'tambah' ? null : <TabBar {...p} items={TABS} />)}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tambah" />
      <Tabs.Screen name="qr" />
      <Tabs.Screen name="riwayat" />
    </Tabs>
  );
}
