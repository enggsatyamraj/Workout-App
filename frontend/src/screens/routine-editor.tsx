import { Redirect, router, Stack, useFocusEffect } from 'expo-router';
import { Alert, BackHandler, Keyboard, Pressable, TextInput, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Sortable from 'react-native-sortables';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { MoreMenu } from '@/components/more-menu';
import { Message } from '@/components/state-view';
import { plural } from '@/lib/labels';
import { useSaveRoutine } from '@/lib/queries';
import { layout, MIN_TOUCH, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { typography } from '@/theme/typography';
import { MAX_SETS, toNewRoutine, useRoutineDraft, type DraftRoutine, type DraftRoutineExercise } from '@/workout/routine-draft';

const ios = process.env.EXPO_OS === 'ios';
const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function RoutineEditorScreen() {
  const { draft } = useRoutineDraft();
  // Reached only by a stale link: the screens that lead here open a draft first
  if (!draft) return <Redirect href="/" />;
  return <Editor draft={draft} />;
}

function Editor({ draft }: { draft: DraftRoutine }) {
  const { colors, scheme } = useTheme();
  const { moveExercise, removeExercise, rename, reorder, setCount } = useRoutineDraft();
  const insets = useSafeAreaInsets();
  const save = useSaveRoutine();
  const scroll = useAnimatedRef<Animated.ScrollView>();

  const cancel = () => {
    if (!draft.changed) return close();
    Alert.alert('Discard changes?', 'What you changed in this routine will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: close },
    ]);
  };

  // Android's back button must not drop the changes without asking
  useFocusEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel();
      return true;
    });
    return () => listener.remove();
  });

  const submit = () => {
    const routine = toNewRoutine(draft);
    if (!routine.name) return Alert.alert('Name this routine', 'For example Chest + Triceps.');
    if (!routine.exercises.length) return Alert.alert('No exercises yet', 'Add at least one exercise to save this routine.');
    save.mutate(
      { id: draft.id, routine },
      { onSuccess: close, onError: (error) => Alert.alert('Routine not saved', error.message) },
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: draft.id ? 'Edit routine' : 'New routine',
          headerTitleAlign: 'center',
          headerTransparent: ios,
          headerLeft: () => (
            <Button variant="text" title="Cancel" onPress={cancel} style={{ minHeight: 36, paddingHorizontal: spacing.sm }} />
          ),
          headerRight: () => (
            <Button
              variant="text"
              title="Save"
              loading={save.isPending}
              onPress={submit}
              style={{ minHeight: 36, paddingHorizontal: spacing.sm }}
            />
          ),
        }}
      />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.ScrollView
          ref={scroll}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: layout.cardGap, padding: layout.screenPadding, paddingBottom: spacing['3xl'] + (ios ? 0 : insets.bottom) }}
        >
          <TextInput
            accessibilityLabel="Routine name"
            placeholder="Routine name, e.g. Chest + Triceps"
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            keyboardAppearance={scheme}
            autoCapitalize="words"
            maxLength={80}
            returnKeyType="done"
            value={draft.name}
            onChangeText={rename}
            style={[
              typography.body,
              {
                minHeight: 56,
                lineHeight: undefined,
                paddingHorizontal: layout.cardPadding,
                borderRadius: radii.setRow,
                borderCurve: 'continuous',
                color: colors.textPrimary,
                backgroundColor: colors.surface,
              },
            ]}
          />

          {draft.exercises.length === 0 && (
            <Message title="No exercises yet" detail="Add the exercises you want in this routine. You can change them any time." />
          )}
          <Sortable.Grid
            data={draft.exercises}
            keyExtractor={(exercise) => exercise.key}
            rowGap={layout.cardGap}
            customHandle
            dragActivationDelay={0}
            activeItemScale={1.03}
            inactiveItemOpacity={0.7}
            overDrag="vertical"
            hapticsEnabled
            scrollableRef={scroll}
            onDragStart={() => Keyboard.dismiss()}
            onDragEnd={({ data, fromIndex, toIndex }) => {
              if (fromIndex !== toIndex) reorder(data);
            }}
            renderItem={({ item, index }) => (
              <ExerciseCard
                exercise={item}
                first={index === 0}
                last={index === draft.exercises.length - 1}
                onCount={(count) => setCount(item.key, count)}
                onMove={(by) => moveExercise(item.key, by)}
                onRemove={() => removeExercise(item.key)}
              />
            )}
          />
          <Button
            variant="tonal"
            title={draft.exercises.length ? 'Add more exercises' : 'Add exercises'}
            onPress={() => router.push('/pick-exercises?for=routine')}
          />
        </Animated.ScrollView>
      </GestureHandlerRootView>
    </>
  );
}

interface ExerciseCardProps {
  exercise: DraftRoutineExercise;
  first: boolean;
  last: boolean;
  onCount: (count: number) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}

function ExerciseCard({ exercise, first, last, onCount, onMove, onRemove }: ExerciseCardProps) {
  const { colors } = useTheme();
  const { name, setCount } = exercise;
  const step = (icon: 'add' | 'minus', by: 1 | -1, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${by > 0 ? 'More' : 'Fewer'} sets of ${name}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onCount(setCount + by)}
      style={({ pressed }) => ({
        width: MIN_TOUCH,
        height: MIN_TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={18} color="textPrimary" />
    </Pressable>
  );

  return (
    <View
      style={{
        gap: spacing.sm,
        padding: layout.cardPadding,
        paddingTop: spacing.sm,
        borderRadius: radii.card,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -spacing.md }}>
        {/* Screen readers reorder with the menu instead */}
        <Sortable.Handle style={{ marginLeft: -spacing.md }}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="drag" size={20} color="textMuted" />
          </View>
        </Sortable.Handle>
        <AppText variant="cardTitle" style={{ flex: 1 }}>{name}</AppText>
        <MoreMenu
          label={`Options for ${name}`}
          actions={[
            { id: 'up', title: 'Move up', image: 'arrow.up', attributes: { hidden: first }, onPress: () => onMove(-1) },
            { id: 'down', title: 'Move down', image: 'arrow.down', attributes: { hidden: last }, onPress: () => onMove(1) },
            { id: 'remove', title: 'Remove', image: 'trash', attributes: { destructive: true }, onPress: onRemove },
          ]}
        />
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          borderRadius: radii.pill,
          backgroundColor: colors.surfaceVariant,
        }}
      >
        {step('minus', -1, setCount <= 1)}
        <AppText accessibilityLiveRegion="polite" variant="button" style={{ minWidth: 56, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
          {plural(setCount, 'set')}
        </AppText>
        {step('add', 1, setCount >= MAX_SETS)}
      </View>
    </View>
  );
}
