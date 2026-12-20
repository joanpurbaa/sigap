import { View } from 'react-native';

import { Colors, Radius } from '@/constants/theme';

/** FigCraft BottomSheetHandle: 20 tall, 40×5 grabber. */
export function SheetHandle() {
  return (
    <View style={{ height: 20, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 40, height: 5, borderRadius: Radius.full, backgroundColor: Colors.border }} />
    </View>
  );
}
