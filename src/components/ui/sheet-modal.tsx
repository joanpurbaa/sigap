import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetHandle } from '@/components/ui/sheet-handle';
import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';

/** Bottom sheet over a scrim (K6/K7). Tap scrim or back button = close. */
export function SheetModal({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Tutup" onPress={onClose} style={{ position: 'absolute', inset: 0, backgroundColor: Colors.scrimSheet }} />
        <View style={{ gap: Spacing.lg, paddingHorizontal: Spacing.lg, paddingBottom: bottom + Spacing.lg, backgroundColor: Colors.surface,
          borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl, boxShadow: Shadow.sheet }}>
          <SheetHandle />
          {children}
        </View>
      </View>
    </Modal>
  );
}
