import React, {useRef, useState} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {DailyWorkoutPlan, Exercise, MuscleGroup} from '../models';
import {
  matchingExercises,
  planForDay,
  planningDates,
  planningMuscles,
} from '../services/musclePlanning';
import {formatMuscleGroup} from '../utils/format';
import {useThemedStyles, ThemeColors, radii, spacing, type} from '../theme';
import {Button} from './Button';
type Props = {
  initialGroup: MuscleGroup | null;
  todayKey: string;
  exercises: Exercise[];
  plans: DailyWorkoutPlan[];
  weeklyFocus: MuscleGroup[];
  onToggleFocus: (group: MuscleGroup) => Promise<void>;
  onAdd: (exercise: Exercise, day: string) => Promise<void>;
  onClose: () => void;
};
export function MusclePlanModal({
  initialGroup,
  todayKey,
  exercises,
  plans,
  weeklyFocus,
  onToggleFocus,
  onAdd,
  onClose,
}: Props): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const [group, setGroup] = useState(initialGroup);
  const [stage, setStage] = useState<'options' | 'exercises'>('options');
  const [day, setDay] = useState(todayKey);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedPlan = planForDay(plans, day);
  const changesRepeating =
    selectedPlan?.recurrence === 'daily' && selectedPlan.dateKey === day;
  const name = group ? formatMuscleGroup(group) : 'Weekly muscle focus';
  async function run(action: () => Promise<void>, success: string) {
    if (lock.current) {
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(success);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not save. Please try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function close() {
    if (!lock.current) {
      onClose();
    }
  }
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={styles.overlay}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.top}>
            <Text style={styles.title}>{name}</Text>
            <Pressable
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Close muscle planning"
              onPress={close}
              style={styles.close}>
              <Text style={styles.link}>Done</Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}>
            {!group ? (
              <>
                <Text style={styles.body}>
                  Choose a body part to save as a focus for this week or add a
                  matching exercise. Focus alone does not schedule exercises.
                </Text>
                {planningMuscles.map(item => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityLabel={`Plan ${formatMuscleGroup(item)}`}
                    disabled={busy}
                    onPress={() => {
                      setGroup(item);
                      setMessage(null);
                      setError(null);
                    }}
                    style={styles.row}>
                    <Text style={styles.name}>{formatMuscleGroup(item)}</Text>
                    <Text style={styles.link}>
                      {weeklyFocus.includes(item) ? '✓ Weekly focus' : '＋'}
                    </Text>
                  </Pressable>
                ))}
              </>
            ) : stage === 'options' ? (
              <>
                <Text style={styles.body}>
                  Choose exercises for a day, or save this body part as a weekly
                  focus.
                </Text>
                <Button
                  label="Add to weekly exercise list"
                  accessibilityLabel={`Choose exercises for ${name}`}
                  onPress={() => {
                    setStage('exercises');
                    setMessage(null);
                    setError(null);
                  }}
                  disabled={busy}
                />
                <View style={styles.gap} />
                <Button
                  label={
                    weeklyFocus.includes(group)
                      ? 'Remove weekly focus'
                      : 'Add body part to this week'
                  }
                  accessibilityLabel={`${
                    weeklyFocus.includes(group) ? 'Remove' : 'Add'
                  } ${name} ${
                    weeklyFocus.includes(group) ? 'from' : 'to'
                  } weekly focus`}
                  variant="blue"
                  disabled={busy}
                  onPress={() =>
                    run(
                      () => onToggleFocus(group),
                      weeklyFocus.includes(group)
                        ? 'Removed from weekly focus.'
                        : 'Saved as a weekly focus. Choose exercises whenever you’re ready.',
                    )
                  }
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Choose another body part"
                  disabled={busy}
                  onPress={() => {
                    setGroup(null);
                    setMessage(null);
                    setError(null);
                  }}
                  style={styles.close}>
                  <Text style={styles.link}>All body parts</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back to muscle options"
                  disabled={busy}
                  onPress={() => setStage('options')}
                  style={styles.close}>
                  <Text style={styles.link}>← Body-part options</Text>
                </Pressable>
                <Text style={styles.body}>
                  Add to a day — existing exercises stay in place.
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {planningDates(todayKey).map(date => (
                    <Pressable
                      key={date}
                      disabled={busy}
                      accessibilityRole="button"
                      accessibilityLabel={`Plan for ${date}`}
                      accessibilityState={{selected: day === date}}
                      onPress={() => {
                        setDay(date);
                        setMessage(null);
                        setError(null);
                      }}
                      style={[
                        styles.date,
                        day === date && styles.dateSelected,
                      ]}>
                      <Text style={styles.name}>
                        {date === todayKey ? 'Today' : date.slice(5)}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                {changesRepeating ? (
                  <Text style={styles.warning}>
                    This day starts a repeating daily plan. Adding here updates
                    that repeating plan too. Choose a later day for a one-day
                    addition.
                  </Text>
                ) : null}
                {selectedPlan && !selectedPlan.enabled ? (
                  <Text style={styles.warning}>
                    This plan is paused. Adding an exercise will not turn on its
                    reminders.
                  </Text>
                ) : null}
                {matchingExercises(exercises, group).length === 0 ? (
                  <Text style={styles.body}>
                    No exercises match this body part yet. Add one in the
                    Library.
                  </Text>
                ) : null}
                {matchingExercises(exercises, group).map(exercise => {
                  const exists = selectedPlan?.exercises.some(
                    item => item.exerciseId === exercise.id,
                  );
                  return (
                    <View key={exercise.id} style={styles.exercise}>
                      <Text style={styles.name}>{exercise.name}</Text>
                      <Text style={styles.body}>
                        {exercise.durationMinutes} min ·{' '}
                        {exercise.muscleGroups
                          .map(formatMuscleGroup)
                          .join(', ')}
                      </Text>
                      <Button
                        label={
                          exists
                            ? 'Already in this day'
                            : changesRepeating
                            ? 'Add to repeating plan'
                            : 'Add to this day'
                        }
                        accessibilityLabel={`Add ${exercise.name}`}
                        disabled={busy || exists}
                        variant="blue"
                        onPress={() =>
                          run(
                            () => onAdd(exercise, day),
                            `${exercise.name} added to ${day}.`,
                          )
                        }
                      />
                    </View>
                  );
                })}
              </>
            )}
            {busy ? (
              <Text accessibilityLiveRegion="polite" style={styles.body}>
                Saving…
              </Text>
            ) : null}
            {message ? (
              <Text accessibilityLiveRegion="polite" style={styles.success}>
                {message}
              </Text>
            ) : null}
            {error ? (
              <Text accessibilityLiveRegion="assertive" style={styles.warning}>
                {error}
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'flex-end',
    },
    sheet: {
      maxHeight: '90%',
      backgroundColor: colors.background,
      borderTopLeftRadius: radii.xl,
      borderTopRightRadius: radii.xl,
      paddingBottom: spacing.xl,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.lg,
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
    },
    title: {...type.heading, color: colors.text, flex: 1},
    content: {padding: spacing.lg, paddingBottom: spacing.xxl},
    body: {...type.body, color: colors.textSecondary, marginBottom: spacing.md},
    name: {...type.heading, color: colors.text},
    link: {...type.caption, color: colors.blueEdge},
    close: {padding: spacing.md, minHeight: 44, justifyContent: 'center'},
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      padding: spacing.lg,
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
    },
    gap: {height: spacing.md},
    date: {
      padding: spacing.md,
      marginRight: spacing.sm,
      marginVertical: spacing.md,
      borderRadius: radii.md,
      borderWidth: 2,
      borderColor: colors.border,
    },
    dateSelected: {backgroundColor: colors.blueSoft, borderColor: colors.blue},
    exercise: {
      backgroundColor: colors.surface,
      borderRadius: radii.md,
      padding: spacing.md,
      marginBottom: spacing.md,
      borderColor: colors.border,
      borderWidth: 1,
    },
    warning: {...type.body, color: colors.redEdge, marginVertical: spacing.md},
    success: {
      ...type.body,
      color: colors.primaryEdge,
      marginVertical: spacing.md,
    },
  });
