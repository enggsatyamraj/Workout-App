import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams, useSegments } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedRef, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Button } from '@/components/button';
import { LoadError, Loading } from '@/components/state-view';
import { UnderlineTabs } from '@/components/underline-tabs';
import { exerciseQuery } from '@/lib/queries';
import type { Exercise, ExerciseSummary } from '@/lib/types';
import { layout, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { useActiveWorkout } from '@/workout/active-workout';
import { HistoryTab } from './history-tab';
import { HowToTab } from './how-to-tab';
import { SummaryTab } from './summary-tab';

type Tab = 'summary' | 'history' | 'how-to';
const TABS: { value: Tab; label: string }[] = [
  { value: 'summary', label: 'Summary' },
  { value: 'history', label: 'History' },
  { value: 'how-to', label: 'How to' },
];

/** Pushed inside the Exercises tab, and shown as a modal over a workout. */
export function ExerciseDetailScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const inModal = useSegments()[0] === 'exercise-info';
  const { data: exercise, error, isPending, refetch } = useQuery(exerciseQuery(id));
  const { addExercises } = useActiveWorkout();
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const [chartTouched, setChartTouched] = useState(false);
  const pager = useAnimatedRef<Animated.ScrollView>();
  const position = useSharedValue(0);

  // The pager is the only source of the current tab, for swipes and for taps
  const onScroll = useAnimatedScrollHandler((event) => {
    if (!width) return;
    const next = event.contentOffset.x / width;
    if (Math.round(next) !== Math.round(position.get())) scheduleOnRN(setIndex, Math.round(next));
    position.set(next);
  });
  const goTo = (tab: Tab) => pager.current?.scrollTo({ x: TABS.findIndex(({ value }) => value === tab) * width, animated: true });

  const open = (next: ExerciseSummary) => router.push(inModal ? `/exercise-info/${next.id}` : `/exercises/${next.id}`);
  const start = async (current: Exercise) => {
    await addExercises([current]);
    router.push('/workout');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen
        options={{
          title: exercise?.name ?? '',
          ...(inModal && {
            headerRight: () => (
              <Button variant="text" title="Done" onPress={() => router.back()} style={{ minHeight: 36, paddingHorizontal: spacing.sm }} />
            ),
          }),
        }}
      />
      <UnderlineTabs tabs={TABS} selected={TABS[index]?.value ?? 'summary'} position={position} onChange={goTo} />
      <View style={{ flex: 1 }}>
        <Animated.ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          bounces={false}
          overScrollMode="never"
          directionalLockEnabled
          scrollEnabled={!chartTouched}
          showsHorizontalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={onScroll}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={{ flex: 1 }}
        >
          {TABS.map(({ value }, page) => (
            <ScrollView
              key={value}
              // Screen readers should only find the page on screen
              accessibilityElementsHidden={page !== index}
              importantForAccessibility={page === index ? 'auto' : 'no-hide-descendants'}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              contentInsetAdjustmentBehavior="automatic"
              style={{ width }}
              contentContainerStyle={{ gap: layout.cardGap, padding: layout.screenPadding, paddingBottom: spacing['3xl'] }}
            >
              {isPending ? (
                <Loading />
              ) : error ? (
                <LoadError error={error} onRetry={() => refetch()} />
              ) : value === 'summary' ? (
                <SummaryTab exercise={exercise} onOpen={open} onAdd={inModal ? undefined : () => start(exercise)} />
              ) : value === 'history' ? (
                <HistoryTab exercise={exercise} onChartTouch={setChartTouched} />
              ) : (
                <HowToTab exercise={exercise} />
              )}
            </ScrollView>
          ))}
        </Animated.ScrollView>
        {/* iOS gives horizontal swipes to the pager, even at the screen edge. This strip of page
            margin sits outside it, so swiping from the edge still goes back. */}
        {process.env.EXPO_OS === 'ios' && !inModal && (
          <View collapsable={false} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: layout.screenPadding }} />
        )}
      </View>
    </View>
  );
}
