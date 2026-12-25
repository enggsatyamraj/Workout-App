import * as Haptics from 'expo-haptics';
import { useRef, useState, type ComponentRef, type Ref } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { layout, MIN_TOUCH, motion, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { TABLE_MAX_FONT_SCALE, tabularNums, typography } from '@/theme/typography';
import type { DraftExercise, DraftSet, SetPatch } from './active-workout';
import { notifyHaptic, tapHaptic } from './haptics';
import { columnsFor, formatValues, metrics, type Metric, type MetricValues } from './metrics';

type InputRef = ComponentRef<typeof TextInput>;

interface ExerciseLogCardProps {
  exercise: DraftExercise;
  onChangeSet: (setId: string, patch: SetPatch) => void;
  onAddSet: () => void;
  onInfo: () => void;
  onRemove: () => void;
}

export function ExerciseLogCard({ exercise, onChangeSet, onAddSet, onInfo, onRemove }: ExerciseLogCardProps) {
  const { colors } = useTheme();
  const { name, sets } = exercise;
  const activeId = sets.find((set) => !set.completed)?.id;
  const done = sets.filter((set) => set.completed).length;
  const headerText = [typography.tableHeader, { color: colors.textMuted }];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={styles.cardHeader}>
        <View style={styles.flex}>
          <Text accessibilityRole="header" style={[typography.cardTitle, { color: colors.textPrimary }]}>
            {name}
          </Text>
          <Text style={[typography.bodyMuted, tabularNums, { color: colors.textMuted }]}>
            {done} of {sets.length} sets done
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`About ${name}`}
          onPress={onInfo}
          style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.surfaceVariant }]}
        >
          <Icon name="info" size={22} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name}`}
          onPress={onRemove}
          style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.surfaceVariant }]}
        >
          <Icon name="remove" size={20} />
        </Pressable>
      </View>

      {/* Each input has its own spoken label, so screen readers skip the column heads */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.columns}>
        <Text maxFontSizeMultiplier={TABLE_MAX_FONT_SCALE} style={[headerText, styles.colSet]}>SET</Text>
        <Text maxFontSizeMultiplier={TABLE_MAX_FONT_SCALE} style={[headerText, styles.flex]}>PREV</Text>
        {columnsFor[exercise.loggingType].map(({ metric }) => (
          <Text
            key={metric}
            maxFontSizeMultiplier={TABLE_MAX_FONT_SCALE}
            style={[headerText, { width: metrics[metric].width, textAlign: 'center' }]}
          >
            {metrics[metric].column}
          </Text>
        ))}
        <View style={styles.colCheck} />
      </View>

      <View style={styles.rows}>
        {sets.map((set, index) => (
          <SetRow
            key={set.id}
            set={set}
            number={index + 1}
            loggingType={exercise.loggingType}
            active={set.id === activeId}
            onChange={(patch) => onChangeSet(set.id, patch)}
          />
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onAddSet}
        style={({ pressed }) => [styles.addSet, pressed && { backgroundColor: colors.surfaceVariant }]}
      >
        <Icon name="add" size={18} color="primary" />
        <Text style={[typography.button, { color: colors.primary }]}>Add set</Text>
      </Pressable>
    </View>
  );
}

interface SetRowProps {
  set: DraftSet;
  number: number;
  loggingType: DraftExercise['loggingType'];
  active: boolean;
  onChange: (patch: SetPatch) => void;
}

function SetRow({ set, number, loggingType, active, onChange }: SetRowProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const inputs = useRef<Partial<Record<Metric, InputRef | null>>>({});
  const scale = useSharedValue(1);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const { completed, previous, values } = set;
  const columns = columnsFor[loggingType];
  const previousText = previous ? formatValues(loggingType, previous) : '';
  const transition = {
    transitionProperty: ['backgroundColor', 'borderColor'] as ('backgroundColor' | 'borderColor')[],
    transitionDuration: reducedMotion ? 0 : motion.check,
  };

  const toggle = () => {
    if (completed) {
      tapHaptic();
      onChange({ completed: false });
      return;
    }

    // Empty fields log last session's numbers, so repeating a set is one tap.
    const filled: MetricValues = { ...values };
    for (const { metric, required } of columns) {
      filled[metric] ||= previous?.[metric] ?? '';
      if (required && metrics[metric].parse(filled[metric]) === null) {
        notifyHaptic(Haptics.NotificationFeedbackType.Warning);
        inputs.current[metric]?.focus();
        return;
      }
    }

    tapHaptic();
    if (!reducedMotion) {
      scale.set(
        withSequence(withTiming(0.85, { duration: motion.check / 3 }), withTiming(1, { duration: (motion.check * 2) / 3 })),
      );
    }
    Keyboard.dismiss(); // uncovers the rest timer
    onChange({ values: filled, completed: true });
  };

  return (
    <Animated.View
      style={[
        styles.row,
        transition,
        { backgroundColor: completed ? colors.completedBg : active ? colors.activeSetBg : colors.surface },
      ]}
    >
      <Text
        accessibilityLabel={`Set ${number}`}
        maxFontSizeMultiplier={TABLE_MAX_FONT_SCALE}
        style={[typography.button, tabularNums, styles.colSet, { color: completed ? colors.completedText : colors.textSecondary }]}
      >
        {number}
      </Text>
      <Text
        accessibilityLabel={previousText ? `Last time ${previousText}` : 'No previous set'}
        maxFontSizeMultiplier={TABLE_MAX_FONT_SCALE}
        numberOfLines={1}
        style={[
          typography.bodyMuted,
          tabularNums,
          styles.flex,
          { color: completed ? colors.completedText : active ? colors.textSecondary : colors.textMuted },
        ]}
      >
        {previousText || '–'}
      </Text>

      {columns.map(({ metric, required }) => {
        const { spoken, width, keyboard, clean, parse } = metrics[metric];
        return (
          <NumberField
            key={metric}
            ref={(input) => {
              inputs.current[metric] = input;
            }}
            accessibilityLabel={`Set ${number} ${spoken}`}
            keyboardType={keyboard}
            value={values[metric] ?? ''}
            placeholder={previous?.[metric] ?? (metric === 'time' ? '0:00' : '0')}
            plain={completed}
            width={width}
            onChangeText={(text) => {
              const next = clean(text);
              if (next !== null) onChange({ values: { ...values, [metric]: next } });
            }}
            onEndEditing={() => {
              // A finished set cannot be left without its numbers
              if (completed && required && parse(values[metric] ?? '') === null) onChange({ completed: false });
            }}
          />
        );
      })}

      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Set ${number} done`}
        accessibilityState={{ checked: completed }}
        onPress={toggle}
        style={styles.colCheck}
      >
        <Animated.View
          style={[
            styles.check,
            transition,
            popStyle,
            completed
              ? { backgroundColor: colors.completed, borderColor: colors.completed }
              : { backgroundColor: 'transparent', borderColor: active ? colors.primary : colors.outline },
          ]}
        >
          {completed && <Icon name="check" size={16} color="onCompleted" />}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

interface NumberFieldProps extends TextInputProps {
  ref: Ref<InputRef>;
  width: number;
  /** Completed sets drop the field background but stay editable. */
  plain: boolean;
}

/** The TextInput is 48pt tall for the finger; the visible field behind it is 40pt. */
function NumberField({ width, plain, onFocus, onBlur, ...props }: NumberFieldProps) {
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ width, height: MIN_TOUCH }}>
      <View
        pointerEvents="none"
        style={[
          styles.fieldBackground,
          {
            backgroundColor: plain && !focused ? 'transparent' : colors.field,
            borderColor: focused ? colors.primary : 'transparent',
          },
        ]}
      />
      <TextInput
        {...props}
        selectTextOnFocus
        keyboardAppearance={scheme}
        maxFontSizeMultiplier={TABLE_MAX_FONT_SCALE}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[typography.numericInput, styles.input, { color: colors.textPrimary }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },

  card: {
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: layout.cardPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 56, marginRight: -spacing.md },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Rows run 8pt past the card text on both sides so the tint has room to breathe
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 28,
    marginHorizontal: -spacing.sm,
    paddingLeft: spacing.sm,
  },
  rows: { gap: spacing.xs, marginHorizontal: -spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 56,
    paddingLeft: spacing.sm,
    borderRadius: radii.setRow,
    borderCurve: 'continuous',
  },
  colSet: { width: 28 },
  colCheck: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  check: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderRadius: radii.check,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },

  fieldBackground: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 0,
    right: 0,
    borderWidth: 2,
    borderRadius: radii.input,
    borderCurve: 'continuous',
  },
  // lineHeight pushes text off centre in an iOS TextInput, so it is cleared here
  input: { flex: 1, padding: 0, lineHeight: undefined, textAlignVertical: 'center', includeFontPadding: false },

  addSet: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    minHeight: MIN_TOUCH,
    marginLeft: -spacing.md,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
  },
});
