import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Card } from '@/components/card';
import { FilterChips } from '@/components/filter-chips';
import { Icon } from '@/components/icon';
import { LineChart } from '@/components/line-chart';
import { LoadError, Loading, Message } from '@/components/state-view';
import { formatDay } from '@/lib/labels';
import { exerciseHistoryQuery } from '@/lib/queries';
import type { Exercise, ExerciseSession } from '@/lib/types';
import { layout, spacing } from '@/theme/layout';
import { formatValues, toValues } from '@/workout/metrics';
import { progressMeasures, type ProgressMeasure } from '@/workout/progress';

type OnTouchActive = (active: boolean) => void;

export function HistoryTab({ exercise, onChartTouch }: { exercise: Exercise; onChartTouch: OnTouchActive }) {
  const { data: sessions, error, isPending, refetch } = useQuery(exerciseHistoryQuery(exercise.id));

  if (isPending) return <Loading />;
  if (error) return <LoadError error={error} onRetry={() => refetch()} />;
  if (!sessions.length) return <Message title="No history yet" detail="Log this exercise in a workout and your progress shows up here." />;

  const measures = progressMeasures[exercise.loggingType];
  return (
    <>
      <Progress measures={measures} sessions={sessions} onChartTouch={onChartTouch} />
      <Records measures={measures} sessions={sessions} />
      <AppText accessibilityRole="header" variant="cardTitle" style={{ paddingTop: spacing.sm }}>Past sets</AppText>
      {sessions.map((session) => (
        <Card key={session.id}>
          <View>
            <AppText variant="cardTitle">{formatDay(session.finishedAt)}</AppText>
            <AppText variant="bodyMuted" color="textMuted">{session.name}</AppText>
          </View>
          <View style={{ gap: spacing.xs }}>
            {session.sets.map((set, index) => (
              <View key={index} accessible style={{ flexDirection: 'row' }}>
                <AppText color="textMuted" style={{ width: 40, fontVariant: ['tabular-nums'] }}>{index + 1}</AppText>
                <AppText style={{ fontVariant: ['tabular-nums'] }}>
                  {formatValues(exercise.loggingType, toValues(set))}
                  {exercise.loggingType === 'reps_bodyweight' && ' reps'}
                </AppText>
              </View>
            ))}
          </View>
        </Card>
      ))}
    </>
  );
}

function Progress({ measures, sessions, onChartTouch }: { measures: ProgressMeasure[]; sessions: ExerciseSession[]; onChartTouch: OnTouchActive }) {
  const [key, setKey] = useState(measures[0]?.key);
  const active = measures.find((measure) => measure.key === key);
  if (!active) return null;

  // The server sends newest first; a chart reads left to right
  const points = sessions
    .flatMap(({ finishedAt, sets }) => {
      const value = active.measure(sets);
      return value === null ? [] : [{ time: Date.parse(finishedAt), value }];
    })
    .reverse();

  return (
    <Card title={active.label}>
      {points.length ? (
        <LineChart key={active.key} points={points} format={active.format} label={active.label} onTouchActive={onChartTouch} />
      ) : (
        <AppText variant="bodyMuted" color="textMuted">None of your sets recorded this.</AppText>
      )}
      <View style={{ marginHorizontal: -layout.cardPadding }}>
        <FilterChips
          options={measures.map((measure) => ({ value: measure.key, label: measure.label }))}
          selected={active.key}
          onChange={(next) => next && setKey(next)}
        />
      </View>
    </Card>
  );
}

function Records({ measures, sessions }: { measures: ProgressMeasure[]; sessions: ExerciseSession[] }) {
  const records = measures.flatMap((measure) => {
    let record: { value: number; date: string } | null = null;
    // Oldest first, so a tie keeps the day it was first reached
    for (const { finishedAt, sets } of [...sessions].reverse()) {
      const value = measure.measure(sets);
      if (value !== null && (!record || value > record.value)) record = { value, date: finishedAt };
    }
    return record ? [{ ...measure, ...record }] : [];
  });

  return (
    <Card title="Personal records">
      {records.map(({ key, label, value, date, format }) => (
        <View key={key} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Icon name="trophy" size={20} color="pr" />
          <View style={{ flex: 1 }}>
            <AppText variant="button">{label}</AppText>
            <AppText variant="chipLabel" color="textMuted">{formatDay(date)}</AppText>
          </View>
          <AppText variant="cardTitle" style={{ fontVariant: ['tabular-nums'] }}>{format(value)}</AppText>
        </View>
      ))}
    </Card>
  );
}
