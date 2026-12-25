import { Platform, type Insets, type ViewStyle } from 'react-native';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
} as const;

export const layout = {
  screenPadding: spacing.lg,
  cardPadding: spacing.lg,
  cardGap: spacing.md,
  headerHeight: 64,
  tabBarHeight: 64,
  floatingBarHeight: 56,
  fabSize: 56,
} as const;

export const radii = {
  check: 8,
  input: 10,
  setRow: 14,
  fab: 18,
  card: 20,
  sheetTop: 28,
  pill: 9999,
} as const;

export const MIN_TOUCH = 48;

/** Extends a control smaller than 48pt to a 48pt target: hitSlop={hitSlopFor(24)} */
export function hitSlopFor(width: number, height: number = width): Insets {
  const x = Math.max(0, Math.ceil((MIN_TOUCH - width) / 2));
  const y = Math.max(0, Math.ceil((MIN_TOUCH - height) / 2));
  return { top: y, bottom: y, left: x, right: x };
}

/**
 * boxShadow instead of shadowOpacity/elevation: it draws only outside the shape.
 * Android `elevation` shows through translucent backgrounds as a grey inner patch.
 * The first layer is the hairline outline; the second is the soft lift.
 */
export function floatingShadow(outline: string): ViewStyle {
  return {
    boxShadow: Platform.select({
      android: `0px 0px 0px 0.5px ${outline}, 0px 1px 4px rgba(0, 0, 0, 0.12)`,
      default: `0px 0px 0px 0.5px ${outline}, 0px 4px 16px rgba(0, 0, 0, 0.08)`,
    }),
  };
}

export const motion = {
  check: 150,
  expand: 250,
  sheet: 300,
} as const;
