import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import type { ThemeColors } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

/** SF Symbols on iOS, Material Symbols on Android. */
const icons = {
  add: { ios: 'plus', android: 'add' },
  check: { ios: 'checkmark', android: 'check' },
  close: { ios: 'xmark', android: 'close' },
  collapse: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  drag: { ios: 'line.3.horizontal', android: 'drag_handle' },
  dumbbell: { ios: 'dumbbell.fill', android: 'exercise' },
  info: { ios: 'info.circle', android: 'info' },
  minus: { ios: 'minus', android: 'remove' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  pause: { ios: 'pause.fill', android: 'pause' },
  person: { ios: 'person.fill', android: 'person' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  remove: { ios: 'trash', android: 'delete' },
  search: { ios: 'magnifyingglass', android: 'search' },
  timer: { ios: 'timer', android: 'timer' },
  trophy: { ios: 'trophy.fill', android: 'trophy' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 24, color = 'textSecondary' }: { name: IconName; size?: number; color?: keyof ThemeColors }) {
  const { colors } = useTheme();
  // Decorative: the control around it carries the spoken label
  return (
    <SymbolView
      name={icons[name]}
      size={size}
      tintColor={colors[color]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    />
  );
}
