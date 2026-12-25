import { MenuView, type MenuAction } from '@expo/ui/community/menu';
import { View } from 'react-native';

import { MIN_TOUCH } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { Icon } from './icon';

/** A "…" button that opens the system menu. */
export function MoreMenu({ label, actions }: { label: string; actions: (MenuAction & { id: string; onPress: () => void })[] }) {
  const { scheme } = useTheme();
  return (
    <MenuView
      colorScheme={scheme}
      actions={actions.map(({ onPress: _, ...action }) => action)}
      onPressAction={({ nativeEvent }) => actions.find(({ id }) => id === nativeEvent.event)?.onPress()}
      style={{ width: MIN_TOUCH, height: MIN_TOUCH }}
    >
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{ width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="more" size={20} />
      </View>
    </MenuView>
  );
}
