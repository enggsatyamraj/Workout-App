import { View } from 'react-native';
import Svg, { Circle, Line, Polygon, Text } from 'react-native-svg';

import { MUSCLE_GROUPS, type Involvement, type MuscleGroup } from '@/lib/muscle-groups';
import { useTheme } from '@/theme/theme-provider';

const WIDTH = 320;
const HEIGHT = 250;
const RADIUS = 92;
// "None" sits just off the centre, so an exercise for one group still draws a shape
const reach: Record<Involvement, number> = { main: 1, assisting: 0.55, none: 0.1 };

const at = (index: number, distance: number) => {
  const angle = (index / MUSCLE_GROUPS.length) * 2 * Math.PI - Math.PI / 2;
  return { x: WIDTH / 2 + Math.cos(angle) * distance * RADIUS, y: HEIGHT / 2 + Math.sin(angle) * distance * RADIUS };
};
const polygon = (distances: number[]) => distances.map((d, i) => { const { x, y } = at(i, d); return `${x},${y}`; }).join(' ');

/** Spider chart of the muscle groups an exercise works. */
export function MuscleRadar({ involvement }: { involvement: Record<MuscleGroup, Involvement> }) {
  const { colors } = useTheme();
  const groupsAt = (level: Involvement) => MUSCLE_GROUPS.filter((group) => involvement[group] === level).join(', ') || 'none';

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Muscle groups. Main: ${groupsAt('main')}. Assisting: ${groupsAt('assisting')}.`}
      style={{ alignItems: 'center' }}
    >
      <Svg width="100%" height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {[0.33, 0.66, 1].map((ring) => (
          <Polygon key={ring} points={polygon(MUSCLE_GROUPS.map(() => ring))} fill="none" stroke={colors.divider} strokeWidth={1} />
        ))}
        {MUSCLE_GROUPS.map((group, index) => (
          <Line key={group} x1={WIDTH / 2} y1={HEIGHT / 2} x2={at(index, 1).x} y2={at(index, 1).y} stroke={colors.divider} strokeWidth={1} />
        ))}
        <Polygon
          points={polygon(MUSCLE_GROUPS.map((group) => reach[involvement[group]]))}
          fill={colors.primary}
          fillOpacity={0.24}
          stroke={colors.primary}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {MUSCLE_GROUPS.map((group, index) => {
          const level = involvement[group];
          const { x, y } = at(index, reach[level]);
          return level === 'none' ? null : (
            <Circle key={group} cx={x} cy={y} r={5} fill={level === 'main' ? colors.primary : colors.surface} stroke={colors.primary} strokeWidth={2} />
          );
        })}
        {MUSCLE_GROUPS.map((group, index) => {
          const { x, y } = at(index, 1.14);
          const side = x - WIDTH / 2;
          return (
            <Text
              key={group}
              x={x}
              y={y + 4}
              textAnchor={Math.abs(side) < 1 ? 'middle' : side > 0 ? 'start' : 'end'}
              fontSize={13}
              fontWeight={involvement[group] === 'main' ? '600' : '400'}
              fill={involvement[group] === 'none' ? colors.textMuted : colors.textPrimary}
            >
              {group}
            </Text>
          );
        })}
      </Svg>
    </View>
  );
}
