
import { AppText } from '@/components/ui/app-text';
import { PressableScale } from '@/components/ui/pressable-scale';
import { AllCategories, Category, type CategoryKey, Colors, IconSize, Layout, Radius, Shadow, Spacing } from '@/constants/theme';

/** FigCraft CategoryChip/<label>/<Default|Active>. Over the map it floats (Shadow.float); on a page (`flat`) a hairline border
 * replaces the shadow, since a horizontal ScrollView clips shadows into dark bands on Android. */
export function CategoryChip({ category, active, flat, onPress }: {
  category: CategoryKey | 'semua';
  active?: boolean;
  flat?: boolean;
  onPress?: () => void;
}) {
  const c = category === 'semua' ? AllCategories : Category[category];
  const fg = active ? Colors.onPrimary : c.fg;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={{
        height: Layout.chip,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingLeft: Spacing.md,
        paddingRight: Spacing.lg,
        borderRadius: Radius.full,
        backgroundColor: active ? Colors.primary : Colors.surface,
        ...(flat
          ? { borderWidth: 1, borderColor: active ? Colors.primary : Colors.border }
          : { boxShadow: Shadow.float }),
      }}>
      <c.Icon size={IconSize.chip} color={fg} />
      <AppText variant="chip" color={active ? Colors.onPrimary : Colors.text}>{c.label}</AppText>
    </PressableScale>
  );
}
