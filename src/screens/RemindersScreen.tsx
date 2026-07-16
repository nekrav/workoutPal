import React, {useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  Pressable,
  View,
} from 'react-native';

import {Button} from '../components/Button';
import {Pill} from '../components/Pill';
import type {Exercise, NewReminderPlan, ReminderPlan, Weekday} from '../models';
import {colors, radii, spacing, type} from '../theme';

type RemindersScreenProps = {
  plans: ReminderPlan[];
  exercises: Exercise[];
  notificationsAvailable: boolean;
  onSavePlan: (plan: NewReminderPlan) => Promise<void>;
  onTogglePlan: (id: string, enabled: boolean) => void;
  onDeletePlan: (id: string) => void;
};

const intervalOptions = [
  {label: 'Every 30 min', minutes: 30},
  {label: 'Every 45 min', minutes: 45},
  {label: 'Every hour', minutes: 60},
  {label: 'Every 90 min', minutes: 90},
  {label: 'Every 2 hours', minutes: 120},
];

const weekdayOptions: Array<{day: Weekday; label: string}> = [
  {day: 1, label: 'Mon'},
  {day: 2, label: 'Tue'},
  {day: 3, label: 'Wed'},
  {day: 4, label: 'Thu'},
  {day: 5, label: 'Fri'},
  {day: 6, label: 'Sat'},
  {day: 0, label: 'Sun'},
];

const TIME_PATTERN = /^([01]?\d|2[0-3]):[0-5]\d$/;

function intervalLabel(minutes: number): string {
  const option = intervalOptions.find(item => item.minutes === minutes);
  return option ? option.label : `Every ${minutes} min`;
}

/**
 * Reminder plans: schedule movement breaks across the workday. One card per
 * plan with a big toggle; the editor keeps every choice to a single tap.
 */
export function RemindersScreen({
  plans,
  exercises,
  notificationsAvailable,
  onSavePlan,
  onTogglePlan,
  onDeletePlan,
}: RemindersScreenProps): JSX.Element {
  const [isEditing, setIsEditing] = useState(false);
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [days, setDays] = useState<Weekday[]>([1, 2, 3, 4, 5]);
  const [mode, setMode] = useState<'random' | 'exercise'>('random');
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleDay(day: Weekday) {
    setDays(current =>
      current.includes(day)
        ? current.filter(item => item !== day)
        : [...current, day],
    );
  }

  async function handleSave() {
    if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
      setError('Times need to look like 09:00 and 17:00.');
      return;
    }

    if (days.length === 0) {
      setError('Pick at least one day.');
      return;
    }

    if (mode === 'exercise' && !exerciseId) {
      setError('Pick the move for this reminder.');
      return;
    }

    try {
      await onSavePlan({
        label: `${intervalLabel(intervalMinutes)} · ${startTime}–${endTime}`,
        intervalMinutes,
        startTime,
        endTime,
        days,
        mode,
        exerciseId: mode === 'exercise' ? exerciseId ?? undefined : undefined,
        enabled: true,
      });
      setError(null);
      setIsEditing(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save reminder',
      );
    }
  }

  if (isEditing) {
    const chosenExercise = exercises.find(item => item.id === exerciseId);

    return (
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>New reminder</Text>
        <Text style={styles.subtitle}>
          We&apos;ll nudge you with a short exercise at each time — tap the
          notification to jump straight into the session.
        </Text>

        <Text style={styles.fieldLabel}>How often?</Text>
        <View style={styles.chipWrap}>
          {intervalOptions.map(option => (
            <Pill
              key={option.minutes}
              label={option.label}
              selected={intervalMinutes === option.minutes}
              onPress={() => setIntervalMinutes(option.minutes)}
            />
          ))}
        </View>

        <Text style={styles.fieldLabel}>During which hours?</Text>
        <View style={styles.timeRow}>
          <TextInput
            accessibilityLabel="Window start time"
            onChangeText={setStartTime}
            placeholder="09:00"
            placeholderTextColor={colors.textMuted}
            style={styles.timeInput}
            value={startTime}
          />
          <Text style={styles.timeDash}>—</Text>
          <TextInput
            accessibilityLabel="Window end time"
            onChangeText={setEndTime}
            placeholder="17:00"
            placeholderTextColor={colors.textMuted}
            style={styles.timeInput}
            value={endTime}
          />
        </View>

        <Text style={styles.fieldLabel}>On which days?</Text>
        <View style={styles.chipWrap}>
          {weekdayOptions.map(option => (
            <Pill
              key={option.day}
              label={option.label}
              accessibilityLabel={`${option.label} reminder day`}
              selected={days.includes(option.day)}
              onPress={() => toggleDay(option.day)}
            />
          ))}
        </View>

        <Text style={styles.fieldLabel}>Which move?</Text>
        <View style={styles.chipWrap}>
          <Pill
            label="🎲 Random every time"
            selected={mode === 'random'}
            onPress={() => setMode('random')}
          />
          <Pill
            label={
              chosenExercise ? `📌 ${chosenExercise.name}` : '📌 Pick a move'
            }
            selected={mode === 'exercise'}
            onPress={() => setMode('exercise')}
          />
        </View>

        {mode === 'exercise' ? (
          <View style={styles.exercisePicker}>
            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator>
              {exercises.map(exercise => (
                <Pressable
                  key={exercise.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${exercise.name}`}
                  accessibilityState={{selected: exerciseId === exercise.id}}
                  onPress={() => setExerciseId(exercise.id)}
                  style={[
                    styles.exerciseOption,
                    exerciseId === exercise.id && styles.exerciseOptionSelected,
                  ]}>
                  <Text
                    style={[
                      styles.exerciseOptionText,
                      exerciseId === exercise.id &&
                        styles.exerciseOptionTextSelected,
                    ]}>
                    {exercise.name} · {exercise.durationMinutes}m
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.editorFooter}>
          <Button
            label="Cancel"
            accessibilityLabel="Cancel new reminder"
            variant="secondary"
            onPress={() => setIsEditing(false)}
          />
          <Button
            label="Save reminder"
            accessibilityLabel="Save reminder"
            onPress={handleSave}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Reminders</Text>
      <Text style={styles.subtitle}>
        Your body isn&apos;t built to sit all day. Schedule breaks and
        we&apos;ll do the remembering.
      </Text>

      {!notificationsAvailable ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            Notifications need a full app rebuild (pod install / gradle sync)
            before reminders can fire.
          </Text>
        </View>
      ) : null}

      {plans.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateEmoji}>⏰</Text>
          <Text style={styles.emptyStateTitle}>No reminders yet</Text>
          <Text style={styles.emptyStateText}>
            Most desk workers start with one short break every hour, 9 to 5.
          </Text>
        </View>
      ) : (
        plans.map(plan => {
          const chosen =
            plan.mode === 'exercise'
              ? exercises.find(item => item.id === plan.exerciseId)
              : null;

          return (
            <View key={plan.id} style={styles.planCard}>
              <View style={styles.planCardHeader}>
                <Text style={styles.planLabel}>{plan.label}</Text>
                <Switch
                  accessibilityLabel={`Toggle reminder ${plan.label}`}
                  onValueChange={value => onTogglePlan(plan.id, value)}
                  thumbColor={colors.white}
                  trackColor={{false: colors.border, true: colors.primary}}
                  value={plan.enabled}
                />
              </View>
              <Text style={styles.planMeta}>
                {chosen ? `📌 ${chosen.name}` : '🎲 Random move each time'}
              </Text>
              <View style={styles.planDaysRow}>
                {weekdayOptions.map(option => (
                  <Text
                    key={option.day}
                    style={[
                      styles.planDay,
                      plan.days.includes(option.day) && styles.planDayActive,
                    ]}>
                    {option.label[0]}
                  </Text>
                ))}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete reminder ${plan.label}`}
                  hitSlop={8}
                  onPress={() => onDeletePlan(plan.id)}
                  style={styles.deleteButton}>
                  <Text style={styles.deleteButtonText}>Remove</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}

      <Button
        label="＋ New reminder"
        accessibilityLabel="Create a new reminder"
        variant="blue"
        onPress={() => {
          setError(null);
          setIsEditing(true);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 140,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  title: {
    ...type.hero,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...type.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  warningCard: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
    borderRadius: radii.lg,
    borderWidth: 2,
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  warningText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  emptyState: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingVertical: spacing.xl,
  },
  emptyStateEmoji: {
    fontSize: 44,
    marginBottom: spacing.sm,
  },
  emptyStateTitle: {
    ...type.heading,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  emptyStateText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 21,
    textAlign: 'center',
  },
  planCard: {
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 2,
    marginBottom: spacing.md,
    padding: spacing.lg,
  },
  planCardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  planLabel: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  planMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  planDaysRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  planDay: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  planDayActive: {
    color: colors.primaryEdge,
  },
  deleteButton: {
    marginLeft: 'auto',
  },
  deleteButtonText: {
    color: colors.redEdge,
    fontSize: 13,
    fontWeight: '800',
  },
  fieldLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
    textTransform: 'uppercase',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  timeInput: {
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 2,
    color: colors.text,
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    textAlign: 'center',
  },
  timeDash: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '800',
  },
  exercisePicker: {
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 2,
    marginTop: spacing.md,
    maxHeight: 220,
  },
  exerciseOption: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  exerciseOptionSelected: {
    backgroundColor: colors.blueSoft,
  },
  exerciseOptionText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  exerciseOptionTextSelected: {
    color: colors.blueEdge,
    fontWeight: '800',
  },
  errorText: {
    color: colors.redEdge,
    fontSize: 14,
    fontWeight: '700',
    marginTop: spacing.lg,
  },
  editorFooter: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
