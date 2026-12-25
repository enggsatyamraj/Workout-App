import { useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Polyline, Text } from 'react-native-svg';

import { spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

export interface ChartPoint {
  /** Milliseconds. */
  time: number;
  value: number;
}

interface LineChartProps {
  /** Oldest first, at least one. */
  points: ChartPoint[];
  format: (value: number) => string;
  /** Spoken name of what is plotted. */
  label: string;
  /** True while a finger is on the chart, so a pager around it can hold still. */
  onTouchActive?: (active: boolean) => void;
}

const HEIGHT = 190;
const PLOT = { top: 12, bottom: HEIGHT - 28, left: 58, rightGap: 14 };

const day = (time: number) => new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** Two or three round values that enclose the data. */
function scaleFor(values: number[]) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const rough = (high - low || high * 0.2 || 1) / 2;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * magnitude).find((n) => n >= rough) ?? rough;
  const start = Math.max(0, Math.floor(low / step) * step - (low === high ? step : 0));
  const ticks = [start];
  while ((ticks.at(-1) ?? 0) < high) ticks.push(start + ticks.length * step);
  return ticks;
}

/** One measure over time. Touch the chart to read any point; it starts on the latest. */
export function LineChart({ points, format, label, onTouchActive }: LineChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [touched, setTouched] = useState<number | null>(null);

  const latest = points.length - 1;
  const selected = touched !== null && touched <= latest ? touched : latest;
  const current = points[selected];
  const first = points[0];
  const last = points[latest];
  if (!current || !first || !last) return null;

  const ticks = scaleFor(points.map((point) => point.value));
  const [min = 0] = ticks;
  const max = ticks.at(-1) ?? 1;
  const right = width - PLOT.rightGap;
  const x = (time: number) =>
    last.time === first.time ? (PLOT.left + right) / 2 : PLOT.left + ((time - first.time) / (last.time - first.time)) * (right - PLOT.left);
  const y = (value: number) => PLOT.bottom - ((value - min) / (max - min || 1)) * (PLOT.bottom - PLOT.top);

  const select = ({ nativeEvent }: GestureResponderEvent) => {
    const distances = points.map((point) => Math.abs(x(point.time) - nativeEvent.locationX));
    setTouched(distances.indexOf(Math.min(...distances)));
  };
  const move = (by: number) => setTouched(Math.min(latest, Math.max(0, selected + by)));

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
        <AppText variant="timerPill">{format(current.value)}</AppText>
        <AppText variant="bodyMuted" color="textMuted">{day(current.time)}</AppText>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${label} over ${points.length} workouts`}
        accessibilityValue={{ text: `${format(current.value)}, ${day(current.time)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => move(nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(event) => {
          onTouchActive?.(true);
          select(event);
        }}
        onResponderMove={select}
        onResponderRelease={() => onTouchActive?.(false)}
        onResponderTerminate={() => onTouchActive?.(false)}
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <Svg width={width} height={HEIGHT} pointerEvents="none">
            {ticks.map((tick) => (
              <Line key={tick} x1={PLOT.left} x2={right} y1={y(tick)} y2={y(tick)} stroke={colors.divider} strokeWidth={1} />
            ))}
            {ticks.map((tick) => (
              <Text key={tick} x={PLOT.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={11} fill={colors.textMuted}>{format(tick)}</Text>
            ))}
            {points.length > 1 && (
              <Line x1={x(current.time)} x2={x(current.time)} y1={PLOT.top} y2={PLOT.bottom} stroke={colors.outline} strokeWidth={1} strokeDasharray="3 3" />
            )}
            <Polyline
              points={points.map((point) => `${x(point.time)},${y(point.value)}`).join(' ')}
              fill="none"
              stroke={colors.primary}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Every point is marked only while there is room for them */}
            {points.map((point, index) =>
              index === selected || points.length <= 12 ? (
                <Circle
                  key={point.time}
                  cx={x(point.time)}
                  cy={y(point.value)}
                  r={index === selected ? 6 : 4}
                  fill={colors.primary}
                  stroke={colors.surface}
                  strokeWidth={2}
                />
              ) : null,
            )}
            {day(first.time) !== day(last.time) && (
              <Text x={PLOT.left} y={HEIGHT - 8} fontSize={11} fill={colors.textMuted}>{day(first.time)}</Text>
            )}
            <Text
              x={points.length > 1 ? right : (PLOT.left + right) / 2}
              y={HEIGHT - 8}
              textAnchor={points.length > 1 ? 'end' : 'middle'}
              fontSize={11}
              fill={colors.textMuted}
            >
              {day(last.time)}
            </Text>
          </Svg>
        )}
      </View>
    </View>
  );
}
