import { View } from 'react-native';

import { radii } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { Icon } from './icon';

/** The dumbbell in front of every exercise row; a check once it is picked. */
export function ExerciseBadge({ selected = false }: { selected?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: radii.input,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? colors.primary : colors.surfaceVariant,
      }}
    >
      <Icon name={selected ? 'check' : 'dumbbell'} size={20} color={selected ? 'onPrimary' : 'textMuted'} />
    </View>
  );
}
