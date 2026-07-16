import React, {useEffect, useMemo, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {Button} from '../components/Button';
import {MuscleBodyMap} from '../components/MuscleBodyMap';
import {Pill} from '../components/Pill';
import type {
  DailyPlanExercise,
  DailyWorkoutPlan,
  Exercise,
  MuscleActivityCounts,
  NewDailyWorkoutPlan,
} from '../models';
import {
  dailyPlanCreationAccess,
  FREE_DAILY_PLAN_LIMIT,
  type PremiumFeatureAccess,
} from '../services/premium';
import {colors, radii, spacing, type} from '../theme';
import {formatMuscleGroup} from '../utils/format';

const durationOptions = [1, 3, 5, 8, 10, 15];
const reminderOptions = [30, 45, 60, 90, 120];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

type DailyPlansScreenProps = {
  todayKey: string;
  plans: DailyWorkoutPlan[];
  exercises: Exercise[];
  muscleCounts: MuscleActivityCounts;
  isSignedIn: boolean;
  isPremium: boolean;
  adaptiveAccess: PremiumFeatureAccess;
  onOpenAccount: () => void;
  onSavePlan: (plan: NewDailyWorkoutPlan & {id?: string}) => Promise<void>;
  onDeletePlan: (id: string) => Promise<void>;
  onGenerateAdaptiveWeek: () => Promise<void>;
  onStartExercise: (exercise: Exercise, durationSeconds: number) => void;
};

type DraftExercise = DailyPlanExercise;

function dateAtNoon(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

function nextDates(todayKey: string): string[] {
  const start = dateAtNoon(todayKey);
  return Array.from({length: 7}, (_, offset) => {
    const day = new Date(start);
    day.setDate(start.getDate() + offset);
    return toDateKey(day);
  });
}

function dayLabel(
  value: string,
  todayKey: string,
): {weekday: string; day: string} {
  if (value === todayKey) {
    return {weekday: 'TODAY', day: String(dateAtNoon(value).getDate())};
  }
  const date = dateAtNoon(value);
  return {
    weekday: date
      .toLocaleDateString(undefined, {weekday: 'short'})
      .toUpperCase(),
    day: String(date.getDate()),
  };
}

function longDate(value: string): string {
  return dateAtNoon(value).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function minutesLabel(minutes: number): string {
  if (minutes === 60) {
    return 'Every hour';
  }
  if (minutes === 120) {
    return 'Every 2 hours';
  }
  return `Every ${minutes} min`;
}

function totalMinutes(exercises: DraftExercise[]): number {
  return Math.round(
    exercises.reduce(
      (sum, item) => sum + item.durationSeconds * Math.max(1, item.sets ?? 1),
      0,
    ) / 60,
  );
}

function totalSets(exercises: DraftExercise[]): number {
  return exercises.reduce((sum, item) => sum + Math.max(1, item.sets ?? 1), 0);
}

function exerciseFor(id: string, exercises: Exercise[]): Exercise | undefined {
  return exercises.find(item => item.id === id);
}

export function DailyPlansScreen({
  todayKey,
  plans,
  exercises,
  muscleCounts,
  isSignedIn,
  isPremium,
  adaptiveAccess,
  onOpenAccount,
  onSavePlan,
  onDeletePlan,
  onGenerateAdaptiveWeek,
  onStartExercise,
}: DailyPlansScreenProps): JSX.Element {
  const dates = useMemo(() => nextDates(todayKey), [todayKey]);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const activePlan =
    plans.find(item => item.dateKey === selectedDate) ??
    [...plans]
      .filter(
        item => item.recurrence === 'daily' && item.dateKey <= selectedDate,
      )
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))[0] ??
    null;
  const creationAccess = dailyPlanCreationAccess({
    isSignedIn,
    isPremium,
    existingPlanCount: plans.length,
    isEditing: activePlan !== null,
  });
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState('My movement plan');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [recurrence, setRecurrence] = useState<'once' | 'daily'>('once');
  const [notificationSound, setNotificationSound] = useState<
    'default' | 'silent'
  >('default');
  const [enabled, setEnabled] = useState(true);
  const [draftExercises, setDraftExercises] = useState<DraftExercise[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [generatingWeek, setGeneratingWeek] = useState(false);

  useEffect(() => {
    setEditing(false);
    setError(null);
    setSearch('');
    if (activePlan) {
      setLabel(activePlan.label);
      setStartTime(activePlan.startTime);
      setEndTime(activePlan.endTime);
      setIntervalMinutes(activePlan.reminderIntervalMinutes);
      setRecurrence(activePlan.recurrence ?? 'once');
      setNotificationSound(activePlan.notificationSound ?? 'default');
      setEnabled(activePlan.enabled);
      setDraftExercises(
        activePlan.exercises.map(item => ({...item, sets: item.sets ?? 1})),
      );
    } else {
      setLabel('My movement plan');
      setStartTime('09:00');
      setEndTime('17:00');
      setIntervalMinutes(60);
      setRecurrence('once');
      setNotificationSound('default');
      setEnabled(true);
      setDraftExercises([]);
    }
  }, [selectedDate, activePlan]);

  const availableExercises = useMemo(() => {
    const query = search.trim().toLowerCase();
    return exercises
      .filter(
        item =>
          !draftExercises.some(selected => selected.exerciseId === item.id),
      )
      .filter(
        item =>
          !query ||
          item.name.toLowerCase().includes(query) ||
          item.muscleGroups.some(group =>
            formatMuscleGroup(group).toLowerCase().includes(query),
          ),
      )
      .slice(0, 12);
  }, [draftExercises, exercises, search]);

  function addExercise(exercise: Exercise) {
    setDraftExercises(current => [
      ...current,
      {
        exerciseId: exercise.id,
        durationSeconds: Math.max(60, exercise.durationMinutes * 60),
        sets: 1,
        order: current.length,
      },
    ]);
  }

  function removeExercise(exerciseId: string) {
    setDraftExercises(current =>
      current
        .filter(item => item.exerciseId !== exerciseId)
        .map((item, order) => ({...item, order})),
    );
  }

  function setDuration(exerciseId: string, minutes: number) {
    setDraftExercises(current =>
      current.map(item =>
        item.exerciseId === exerciseId
          ? {...item, durationSeconds: minutes * 60}
          : item,
      ),
    );
  }

  function setExerciseSets(exerciseId: string, sets: number) {
    setDraftExercises(current =>
      current.map(item =>
        item.exerciseId === exerciseId
          ? {...item, sets: Math.max(1, Math.min(20, sets))}
          : item,
      ),
    );
  }

  function moveExercise(exerciseId: string, direction: -1 | 1) {
    setDraftExercises(current => {
      const index = current.findIndex(item => item.exerciseId === exerciseId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) {
        return current;
      }
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, order) => ({...item, order}));
    });
  }

  async function save() {
    if (!label.trim()) {
      setError('Give this plan a name.');
      return;
    }
    if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
      setError('Use 24-hour times like 09:00 and 17:00.');
      return;
    }
    if (startTime >= endTime) {
      setError('The reminder window must end after it starts.');
      return;
    }
    if (draftExercises.length === 0) {
      setError('Choose at least one exercise for this day.');
      return;
    }
    if (!creationAccess.allowed) {
      setError(
        creationAccess.reason === 'account-required'
          ? 'Create an account to add more than two custom workouts.'
          : 'WorkoutPal Premium is required for more than two custom workouts.',
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSavePlan({
        id: activePlan?.id,
        dateKey:
          activePlan?.recurrence === 'daily'
            ? activePlan.dateKey
            : selectedDate,
        label: label.trim(),
        startTime,
        endTime,
        reminderIntervalMinutes: intervalMinutes,
        recurrence,
        notificationSound,
        enabled,
        exercises: draftExercises,
      });
      setEditing(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save your plan.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function removePlan() {
    if (!activePlan) {
      return;
    }
    await onDeletePlan(activePlan.id);
    setEditing(false);
  }

  async function generateWeek() {
    setGeneratingWeek(true);
    setError(null);
    try {
      await onGenerateAdaptiveWeek();
      setEditing(false);
    } catch (generateError) {
      setError(
        generateError instanceof Error
          ? generateError.message
          : 'Unable to build your adaptive week.',
      );
    } finally {
      setGeneratingWeek(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>PLAN · MOVE · REPEAT</Text>
          <Text style={styles.title}>Daily plan</Text>
        </View>
        <View style={styles.headerMetric}>
          <Text style={styles.headerMetricValue}>
            {activePlan?.exercises.length ?? 0}
          </Text>
          <Text style={styles.headerMetricLabel}>moves</Text>
        </View>
      </View>
      <Text style={styles.subtitle}>
        Choose the moves, set each timer, and let WorkoutPal keep your day on
        track.
      </Text>

      <View style={styles.adaptiveCard}>
        <Text style={styles.adaptiveEyebrow}>ADAPTIVE WEEKLY PLAN</Text>
        <Text style={styles.adaptiveTitle}>Coach builds the next 7 days</Text>
        <Text style={styles.adaptiveText}>
          Mixes 2–3 strength days, mobility, cardio, recovery, missed-day
          catch-up, and rotates away from muscles you just trained.
        </Text>
        {!adaptiveAccess.allowed ? (
          <Text style={styles.adaptivePremiumHint}>{adaptiveAccess.label}</Text>
        ) : null}
        <Button
          label={generatingWeek ? 'Building…' : 'Build adaptive week'}
          accessibilityLabel="Build adaptive weekly workout plan"
          variant="blue"
          disabled={generatingWeek || exercises.length === 0}
          onPress={generateWeek}
        />
      </View>

      <ScrollView
        horizontal
        contentContainerStyle={styles.dateStrip}
        showsHorizontalScrollIndicator={false}>
        {dates.map(value => {
          const display = dayLabel(value, todayKey);
          const selected = value === selectedDate;
          const hasPlan = plans.some(
            plan =>
              plan.dateKey === value ||
              (plan.recurrence === 'daily' && plan.dateKey <= value),
          );
          return (
            <Pressable
              accessibilityLabel={`Select ${longDate(value)}`}
              accessibilityState={{selected}}
              key={value}
              onPress={() => setSelectedDate(value)}
              style={[styles.dateCard, selected && styles.dateCardSelected]}>
              <Text
                style={[
                  styles.dateWeekday,
                  selected && styles.dateTextSelected,
                ]}>
                {display.weekday}
              </Text>
              <Text
                style={[
                  styles.dateNumber,
                  selected && styles.dateTextSelected,
                ]}>
                {display.day}
              </Text>
              <View
                style={[styles.dateDot, hasPlan && styles.dateDotPlanned]}
              />
            </Pressable>
          );
        })}
      </ScrollView>

      {!editing && activePlan ? (
        <View style={styles.planShell}>
          <View style={styles.planCard}>
            <View style={styles.planTopRow}>
              <View style={styles.planTitleBlock}>
                <Text style={styles.planDate}>
                  {activePlan.recurrence === 'daily'
                    ? `EVERY DAY · STARTED ${longDate(activePlan.dateKey)}`
                    : longDate(activePlan.dateKey)}
                </Text>
                <Text style={styles.planTitle}>{activePlan.label}</Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  !activePlan.enabled && styles.statusPillOff,
                ]}>
                <Text style={styles.statusPillText}>
                  {activePlan.enabled ? 'ACTIVE' : 'PAUSED'}
                </Text>
              </View>
            </View>
            <View style={styles.planMetrics}>
              <View style={styles.planMetric}>
                <Text style={styles.planMetricValue}>
                  {totalMinutes(activePlan.exercises)}
                </Text>
                <Text style={styles.planMetricLabel}>minutes</Text>
              </View>
              <View style={styles.planMetricDivider} />
              <View style={styles.planMetric}>
                <Text style={styles.planMetricValue}>
                  {totalSets(activePlan.exercises)}
                </Text>
                <Text style={styles.planMetricLabel}>sets</Text>
              </View>
              <View style={styles.planMetricDivider} />
              <View style={styles.planMetricWide}>
                <Text style={styles.planMetricValueSmall}>
                  {minutesLabel(activePlan.reminderIntervalMinutes)}
                </Text>
                <Text style={styles.planMetricLabel}>
                  {activePlan.startTime}–{activePlan.endTime}
                </Text>
              </View>
            </View>

            <View style={styles.timeline}>
              {activePlan.exercises.map((item, index) => {
                const exercise = exerciseFor(item.exerciseId, exercises);
                if (!exercise) {
                  return null;
                }
                return (
                  <View key={item.exerciseId} style={styles.timelineRow}>
                    <View style={styles.timelineRail}>
                      <View style={styles.timelineNumber}>
                        <Text style={styles.timelineNumberText}>
                          {index + 1}
                        </Text>
                      </View>
                      {index < activePlan.exercises.length - 1 ? (
                        <View style={styles.timelineLine} />
                      ) : null}
                    </View>
                    <View style={styles.timelineBody}>
                      <Text style={styles.exerciseName}>{exercise.name}</Text>
                      <View style={styles.muscleRow}>
                        <Text style={styles.muscleTag}>
                          {item.sets ?? 1}{' '}
                          {(item.sets ?? 1) === 1 ? 'set' : 'sets'}
                        </Text>
                        {exercise.muscleGroups.slice(0, 2).map(group => (
                          <Text key={group} style={styles.muscleTag}>
                            {formatMuscleGroup(group)}
                          </Text>
                        ))}
                      </View>
                    </View>
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationValue}>
                        {Math.round(item.durationSeconds / 60)}
                      </Text>
                      <Text style={styles.durationUnit}>MIN</Text>
                    </View>
                    <Pressable
                      accessibilityLabel={`Start planned ${exercise.name}`}
                      onPress={() =>
                        onStartExercise(exercise, item.durationSeconds)
                      }
                      style={styles.playButton}>
                      <Text style={styles.playButtonText}>▶</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <Button
              label="Edit this plan"
              variant="blue"
              onPress={() => setEditing(true)}
            />
          </View>
        </View>
      ) : !editing ? (
        <View style={styles.emptyPlan}>
          <View style={styles.emptyIcon}>
            <Text style={styles.emptyIconText}>＋</Text>
          </View>
          <Text style={styles.emptyTitle}>
            {creationAccess.allowed
              ? 'Build today’s workout'
              : creationAccess.reason === 'account-required'
              ? 'Your two free workouts are ready'
              : 'Unlock unlimited workouts'}
          </Text>
          <Text style={styles.emptyText}>
            {creationAccess.allowed
              ? 'Pick exercises, give each one its own timer, then choose how often you want a nudge.'
              : creationAccess.reason === 'account-required'
              ? `Free users can save ${FREE_DAILY_PLAN_LIMIT} custom workouts. Create an account to upgrade and add more.`
              : 'Premium removes ads and lets you save as many custom daily workouts as you want.'}
          </Text>
          <Button
            accessibilityLabel={
              creationAccess.allowed
                ? 'Build daily workout plan'
                : creationAccess.reason === 'account-required'
                ? 'Create account for more workouts'
                : 'Unlock premium for unlimited workouts'
            }
            label={
              creationAccess.allowed
                ? 'Build my plan'
                : creationAccess.reason === 'account-required'
                ? 'Create account'
                : 'Unlock Premium'
            }
            variant={creationAccess.allowed ? 'blue' : 'gold'}
            onPress={() =>
              creationAccess.allowed ? setEditing(true) : onOpenAccount()
            }
          />
        </View>
      ) : (
        <View style={styles.editorShell}>
          <View style={styles.editorCard}>
            <Text style={styles.editorEyebrow}>
              {longDate(selectedDate).toUpperCase()}
            </Text>
            <Text style={styles.editorTitle}>
              {activePlan ? 'Edit your plan' : 'Build your plan'}
            </Text>

            <Text style={styles.fieldLabel}>Plan name</Text>
            <TextInput
              accessibilityLabel="Daily plan name"
              onChangeText={setLabel}
              placeholder="Afternoon energy reset"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              value={label}
            />

            <View style={styles.fieldHeadingRow}>
              <Text style={styles.fieldLabel}>Selected exercises</Text>
              <Text style={styles.fieldMeta}>
                {totalMinutes(draftExercises)} min total
              </Text>
            </View>
            {draftExercises.length === 0 ? (
              <View style={styles.selectedEmpty}>
                <Text style={styles.selectedEmptyText}>
                  Your workout is empty. Add moves below.
                </Text>
              </View>
            ) : (
              draftExercises.map((item, index) => {
                const exercise = exerciseFor(item.exerciseId, exercises);
                if (!exercise) {
                  return null;
                }
                const selectedMinutes = Math.round(item.durationSeconds / 60);
                return (
                  <View key={item.exerciseId} style={styles.selectedCard}>
                    <View style={styles.selectedHeader}>
                      <View style={styles.selectedOrder}>
                        <Text style={styles.selectedOrderText}>
                          {index + 1}
                        </Text>
                      </View>
                      <View style={styles.selectedBody}>
                        <Text style={styles.selectedName}>{exercise.name}</Text>
                        <Text style={styles.selectedMuscles} numberOfLines={1}>
                          {exercise.muscleGroups
                            .map(formatMuscleGroup)
                            .join(' · ')}
                        </Text>
                      </View>
                      <View style={styles.reorderButtons}>
                        <Pressable
                          accessibilityLabel={`Move ${exercise.name} up`}
                          disabled={index === 0}
                          onPress={() => moveExercise(item.exerciseId, -1)}
                          style={styles.reorderButton}>
                          <Text style={styles.reorderText}>↑</Text>
                        </Pressable>
                        <Pressable
                          accessibilityLabel={`Move ${exercise.name} down`}
                          disabled={index === draftExercises.length - 1}
                          onPress={() => moveExercise(item.exerciseId, 1)}
                          style={styles.reorderButton}>
                          <Text style={styles.reorderText}>↓</Text>
                        </Pressable>
                      </View>
                      <Pressable
                        accessibilityLabel={`Remove ${exercise.name} from plan`}
                        onPress={() => removeExercise(item.exerciseId)}
                        style={styles.removeButton}>
                        <Text style={styles.removeButtonText}>×</Text>
                      </Pressable>
                    </View>
                    <ScrollView
                      horizontal
                      contentContainerStyle={styles.durationOptions}
                      showsHorizontalScrollIndicator={false}>
                      {durationOptions.map(minutes => (
                        <Pill
                          accessibilityLabel={`Set ${exercise.name} duration to ${minutes} minutes`}
                          key={minutes}
                          label={`${minutes} min`}
                          onPress={() => setDuration(item.exerciseId, minutes)}
                          selected={selectedMinutes === minutes}
                        />
                      ))}
                    </ScrollView>
                    <View style={styles.setsRow}>
                      <Text style={styles.setsLabel}>
                        SETS / DAILY FREQUENCY
                      </Text>
                      <View style={styles.stepper}>
                        <Pressable
                          accessibilityLabel={`Decrease ${exercise.name} sets`}
                          disabled={(item.sets ?? 1) <= 1}
                          onPress={() =>
                            setExerciseSets(
                              item.exerciseId,
                              (item.sets ?? 1) - 1,
                            )
                          }
                          style={styles.stepperButton}>
                          <Text style={styles.stepperButtonText}>−</Text>
                        </Pressable>
                        <Text style={styles.stepperValue}>
                          {item.sets ?? 1}
                        </Text>
                        <Pressable
                          accessibilityLabel={`Increase ${exercise.name} sets`}
                          disabled={(item.sets ?? 1) >= 20}
                          onPress={() =>
                            setExerciseSets(
                              item.exerciseId,
                              (item.sets ?? 1) + 1,
                            )
                          }
                          style={styles.stepperButton}>
                          <Text style={styles.stepperButtonText}>＋</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })
            )}

            <Text style={styles.fieldLabel}>Add exercises</Text>
            <TextInput
              accessibilityLabel="Search exercises for daily plan"
              onChangeText={setSearch}
              placeholder="Search by move or body area…"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              value={search}
            />
            <View style={styles.exercisePicker}>
              {availableExercises.map(exercise => (
                <Pressable
                  accessibilityLabel={`Add ${exercise.name} to plan`}
                  key={exercise.id}
                  onPress={() => addExercise(exercise)}
                  style={styles.pickerRow}>
                  <View style={styles.pickerPlus}>
                    <Text style={styles.pickerPlusText}>＋</Text>
                  </View>
                  <View style={styles.pickerBody}>
                    <Text style={styles.pickerName}>{exercise.name}</Text>
                    <Text style={styles.pickerMeta} numberOfLines={1}>
                      {exercise.muscleGroups.map(formatMuscleGroup).join(' · ')}
                    </Text>
                  </View>
                  <Text style={styles.pickerDuration}>
                    {exercise.durationMinutes}m
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Reminder window</Text>
            <View style={styles.timeRow}>
              <View style={styles.timeField}>
                <Text style={styles.miniLabel}>FIRST EXERCISE</Text>
                <TextInput
                  accessibilityLabel="Daily plan reminder start time"
                  onChangeText={setStartTime}
                  style={styles.timeInput}
                  value={startTime}
                />
              </View>
              <Text style={styles.timeArrow}>→</Text>
              <View style={styles.timeField}>
                <Text style={styles.miniLabel}>END</Text>
                <TextInput
                  accessibilityLabel="Daily plan reminder end time"
                  onChangeText={setEndTime}
                  style={styles.timeInput}
                  value={endTime}
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Remind me</Text>
            <View style={styles.intervalWrap}>
              {reminderOptions.map(minutes => (
                <Pill
                  key={minutes}
                  label={minutesLabel(minutes)}
                  onPress={() => setIntervalMinutes(minutes)}
                  selected={intervalMinutes === minutes}
                />
              ))}
            </View>

            <Text style={styles.fieldLabel}>Repeat</Text>
            <View style={styles.intervalWrap}>
              <Pill
                accessibilityLabel="Run workout once"
                label="This day only"
                onPress={() => setRecurrence('once')}
                selected={recurrence === 'once'}
              />
              <Pill
                accessibilityLabel="Repeat workout every day"
                label="Every day"
                onPress={() => setRecurrence('daily')}
                selected={recurrence === 'daily'}
              />
            </View>

            <Text style={styles.fieldLabel}>Notification sound</Text>
            <View style={styles.intervalWrap}>
              <Pill
                accessibilityLabel="Use default notification sound"
                label="Sound on"
                onPress={() => setNotificationSound('default')}
                selected={notificationSound === 'default'}
              />
              <Pill
                accessibilityLabel="Use silent notifications"
                label="Silent"
                onPress={() => setNotificationSound('silent')}
                selected={notificationSound === 'silent'}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleBody}>
                <Text style={styles.toggleTitle}>Plan reminders</Text>
                <Text style={styles.toggleText}>
                  Schedule notifications for this day.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Enable daily plan reminders"
                onValueChange={setEnabled}
                thumbColor={colors.white}
                trackColor={{false: colors.border, true: colors.primary}}
                value={enabled}
              />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <Button
              accessibilityLabel="Save daily workout plan"
              disabled={saving}
              label={saving ? 'Saving…' : 'Save daily plan'}
              onPress={save}
            />
            <Button
              label="Cancel"
              variant="secondary"
              onPress={() => setEditing(false)}
            />
            {activePlan ? (
              <Pressable
                accessibilityLabel="Delete daily workout plan"
                onPress={removePlan}
                style={styles.deletePlan}>
                <Text style={styles.deletePlanText}>Delete this plan</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}

      <MuscleBodyMap counts={muscleCounts} />

      <View style={styles.insightCard}>
        <Text style={styles.insightEmoji}>◎</Text>
        <View style={styles.insightBody}>
          <Text style={styles.insightTitle}>Balance your movement</Text>
          <Text style={styles.insightText}>
            Lighter areas have had fewer sessions. Use the muscle tags above to
            add a move that fills the gap.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: 140,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: colors.blueEdge,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 3,
  },
  title: {...type.hero, color: colors.text},
  subtitle: {...type.body, color: colors.textSecondary, marginTop: -10},
  adaptiveCard: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
    borderRadius: radii.xl,
    borderWidth: 2,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  adaptiveEyebrow: {
    color: colors.blueEdge,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  adaptiveTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  adaptiveText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },
  adaptivePremiumHint: {
    color: colors.goldEdge,
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 17,
  },
  headerMetric: {
    alignItems: 'center',
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
    borderRadius: radii.lg,
    borderWidth: 2,
    minWidth: 58,
    padding: 7,
  },
  headerMetricValue: {color: colors.blueEdge, fontSize: 20, fontWeight: '900'},
  headerMetricLabel: {color: colors.blueEdge, fontSize: 10, fontWeight: '800'},
  dateStrip: {gap: 9, paddingVertical: 2},
  dateCard: {
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 2,
    height: 76,
    justifyContent: 'center',
    width: 58,
  },
  dateCardSelected: {
    backgroundColor: colors.blue,
    borderColor: colors.blueEdge,
    transform: [{translateY: -2}],
  },
  dateWeekday: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  dateNumber: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    marginVertical: 1,
  },
  dateTextSelected: {color: colors.white},
  dateDot: {
    backgroundColor: 'transparent',
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  dateDotPlanned: {backgroundColor: colors.gold},
  planShell: {
    backgroundColor: colors.blueSoft,
    borderColor: '#B8E7FC',
    borderRadius: 28,
    borderWidth: 2,
    padding: 5,
  },
  planCard: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 22,
    borderWidth: 2,
    gap: spacing.lg,
    padding: spacing.lg,
  },
  planTopRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  planTitleBlock: {flex: 1},
  planDate: {
    color: colors.blueEdge,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  planTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 3,
  },
  statusPill: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusPillOff: {backgroundColor: colors.backgroundAlt},
  statusPillText: {
    color: colors.primaryEdge,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  planMetrics: {
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.lg,
    flexDirection: 'row',
    padding: spacing.md,
  },
  planMetric: {alignItems: 'center', flex: 1},
  planMetricWide: {alignItems: 'center', flex: 1.7},
  planMetricValue: {color: colors.text, fontSize: 19, fontWeight: '900'},
  planMetricValueSmall: {color: colors.text, fontSize: 12, fontWeight: '900'},
  planMetricLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  planMetricDivider: {backgroundColor: colors.border, height: 28, width: 2},
  timeline: {gap: 0},
  timelineRow: {alignItems: 'center', flexDirection: 'row', minHeight: 72},
  timelineRail: {alignItems: 'center', alignSelf: 'stretch', width: 32},
  timelineNumber: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderColor: colors.primaryEdge,
    borderRadius: 15,
    borderWidth: 2,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  timelineNumberText: {color: colors.white, fontSize: 12, fontWeight: '900'},
  timelineLine: {backgroundColor: colors.primarySoft, flex: 1, width: 3},
  timelineBody: {flex: 1, paddingHorizontal: spacing.sm},
  exerciseName: {color: colors.text, fontSize: 15, fontWeight: '900'},
  muscleRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4},
  muscleTag: {
    backgroundColor: colors.purpleSoft,
    borderRadius: radii.pill,
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  durationBadge: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
    borderRadius: 12,
    borderWidth: 2,
    marginRight: 7,
    minWidth: 42,
    paddingVertical: 4,
  },
  durationValue: {color: colors.text, fontSize: 15, fontWeight: '900'},
  durationUnit: {color: colors.textSecondary, fontSize: 7, fontWeight: '900'},
  playButton: {
    alignItems: 'center',
    backgroundColor: colors.blue,
    borderBottomColor: colors.blueEdge,
    borderBottomWidth: 4,
    borderRadius: 18,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  playButtonText: {color: colors.white, fontSize: 12, fontWeight: '900'},
  emptyPlan: {
    alignItems: 'center',
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
    borderRadius: 24,
    borderStyle: 'dashed',
    borderWidth: 2,
    gap: spacing.md,
    padding: spacing.xl,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: colors.blue,
    borderRadius: 29,
    borderWidth: 2,
    height: 58,
    justifyContent: 'center',
    width: 58,
  },
  emptyIconText: {color: colors.blue, fontSize: 30, fontWeight: '700'},
  emptyTitle: {color: colors.text, fontSize: 20, fontWeight: '900'},
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    textAlign: 'center',
  },
  editorShell: {
    backgroundColor: '#FFF9E5',
    borderColor: colors.goldSoft,
    borderRadius: 28,
    borderWidth: 2,
    padding: 5,
  },
  editorCard: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 22,
    borderWidth: 2,
    gap: spacing.md,
    padding: spacing.lg,
  },
  editorEyebrow: {
    color: colors.goldEdge,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  editorTitle: {color: colors.text, fontSize: 24, fontWeight: '900'},
  fieldHeadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 4,
  },
  fieldMeta: {color: colors.textSecondary, fontSize: 11, fontWeight: '800'},
  input: {
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 2,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  selectedEmpty: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.md,
    padding: spacing.lg,
  },
  selectedEmptyText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  selectedCard: {
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 2,
    gap: spacing.sm,
    padding: spacing.md,
  },
  selectedHeader: {alignItems: 'center', flexDirection: 'row'},
  selectedOrder: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 13,
    height: 26,
    justifyContent: 'center',
    marginRight: 8,
    width: 26,
  },
  selectedOrderText: {color: colors.white, fontSize: 11, fontWeight: '900'},
  selectedBody: {flex: 1},
  selectedName: {color: colors.text, fontSize: 14, fontWeight: '900'},
  selectedMuscles: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  reorderButtons: {flexDirection: 'row'},
  reorderButton: {
    alignItems: 'center',
    height: 30,
    justifyContent: 'center',
    width: 25,
  },
  reorderText: {color: colors.blue, fontSize: 16, fontWeight: '900'},
  removeButton: {
    alignItems: 'center',
    backgroundColor: colors.redSoft,
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  removeButtonText: {color: colors.redEdge, fontSize: 18, fontWeight: '900'},
  durationOptions: {gap: 7},
  setsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  setsLabel: {
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  stepper: {alignItems: 'center', flexDirection: 'row', gap: 10},
  stepperButton: {
    alignItems: 'center',
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
    borderRadius: 14,
    borderWidth: 2,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  stepperButtonText: {color: colors.blueEdge, fontSize: 17, fontWeight: '900'},
  stepperValue: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    minWidth: 20,
    textAlign: 'center',
  },
  exercisePicker: {
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 2,
    maxHeight: 375,
    overflow: 'hidden',
  },
  pickerRow: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 58,
    paddingHorizontal: spacing.md,
  },
  pickerPlus: {
    alignItems: 'center',
    backgroundColor: colors.blueSoft,
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    marginRight: 9,
    width: 28,
  },
  pickerPlusText: {color: colors.blue, fontSize: 17, fontWeight: '900'},
  pickerBody: {flex: 1},
  pickerName: {color: colors.text, fontSize: 13, fontWeight: '900'},
  pickerMeta: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  pickerDuration: {color: colors.textMuted, fontSize: 11, fontWeight: '900'},
  timeRow: {alignItems: 'center', flexDirection: 'row', gap: spacing.sm},
  timeField: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
    borderRadius: radii.lg,
    borderWidth: 2,
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  miniLabel: {
    color: colors.blueEdge,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  timeInput: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '900',
    paddingVertical: 2,
  },
  timeArrow: {color: colors.textMuted, fontSize: 18, fontWeight: '900'},
  intervalWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 7},
  toggleRow: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    padding: spacing.md,
  },
  toggleBody: {flex: 1},
  toggleTitle: {color: colors.text, fontSize: 14, fontWeight: '900'},
  toggleText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  errorText: {
    backgroundColor: colors.redSoft,
    borderRadius: radii.md,
    color: colors.redEdge,
    fontSize: 12,
    fontWeight: '800',
    padding: spacing.md,
  },
  deletePlan: {alignItems: 'center', padding: spacing.md},
  deletePlanText: {color: colors.redEdge, fontSize: 13, fontWeight: '800'},
  insightCard: {
    alignItems: 'center',
    backgroundColor: colors.purpleSoft,
    borderColor: colors.purple,
    borderRadius: radii.lg,
    borderWidth: 2,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  insightEmoji: {color: colors.purple, fontSize: 30, fontWeight: '900'},
  insightBody: {flex: 1},
  insightTitle: {color: colors.text, fontSize: 14, fontWeight: '900'},
  insightText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
    marginTop: 3,
  },
});
