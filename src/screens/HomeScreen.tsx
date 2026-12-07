import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';

import {Button} from '../components/Button';
import {BrandMark} from '../components/BrandMark';
import {HealthNuggetCard} from '../components/HealthNuggetCard';
import {DailyGoalCard} from '../components/DailyGoalCard';
import {MuscleBodyMap} from '../components/MuscleBodyMap';
import type {MuscleGroup} from '../models';
import {Pill} from '../components/Pill';
import type {Exercise, MuscleActivityCounts} from '../models';
import type {CoachRecommendation} from '../services/coach';
import type {GamificationSummary} from '../services/gamification';

import {
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';
import {formatMillisAsWait, formatMuscleGroup} from '../utils/format';

type HomeScreenProps = {
  remindedExercise?: Exercise | null;
  remindedDurationSeconds?: number | null;
  onStartReminder?: () => void;
  todayMuscleCounts: MuscleActivityCounts | null;
  plannedMuscleCounts: MuscleActivityCounts;
  muscleMapError: boolean;
  streak: number;
  totalXp: number;
  todayCompleted: number;
  dailyGoal: number;
  todayKey: string;
  nextReminderMs: number | null;
  hasReminderPlans: boolean;
  suggestions: Exercise[];
  todaysCoach: CoachRecommendation;
  gamification: GamificationSummary;

  firstRunPlanReady?: boolean;
  accountName: string | null;
  assessmentSummary?: string | null;
  onStartRandom: () => void;
  onStartExercise: (exercise: Exercise) => void;
  onStartCoach: () => void;
  onOpenPlans: () => void;
  onGoToReminders: () => void;
  onOpenAccount: () => void;
  onSelectMuscle?: (group: MuscleGroup) => void;
  onOpenWeeklyFocus?: () => void;
  weeklyFocusLabel?: string;
};

function accountInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map(part => part[0] ?? '')
      .join('')
      .toUpperCase() || '?'
  );
}

/**
 * Today screen — one giant primary action (start a break), the daily goal,
 * the next reminder, and a couple of quick picks. Nothing else to think about.
 */
export function HomeScreen({
  remindedExercise,
  remindedDurationSeconds,
  onStartReminder,
  todayMuscleCounts,
  plannedMuscleCounts,
  muscleMapError,
  streak,
  totalXp,
  todayCompleted,
  dailyGoal,
  todayKey,
  nextReminderMs,
  hasReminderPlans,
  suggestions,
  todaysCoach,
  gamification,

  firstRunPlanReady,
  accountName,
  assessmentSummary,
  onStartRandom,
  onStartExercise,
  onStartCoach,
  onOpenPlans,
  onGoToReminders,
  onOpenAccount,
  onSelectMuscle,
  onOpenWeeklyFocus,
  weeklyFocusLabel,
}: HomeScreenProps): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const goalMet = todayCompleted >= dailyGoal;
  const activeQuest =
    gamification.quests.find(quest => !quest.complete) ??
    gamification.quests[0];
  const nextBadge = gamification.badges.find(badge => !badge.unlocked);
  const rankProgress = Math.round(gamification.rank.progress * 100);
  const streakRisk = todayCompleted === 0 && streak > 0;
  const heroTitle = goalMet
    ? 'Goal crushed. Keep rolling?'
    : todayCompleted > 0
    ? 'Great start — keep moving!'
    : 'Ready for a movement break?';

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <View style={styles.headerRow}>
        <View style={styles.brandRow}>
          <BrandMark />
          <Text style={styles.brand}>RepBreak</Text>
        </View>
        <View style={styles.statChips}>
          <View style={[styles.statChip, styles.statChipStreak]}>
            <Text style={styles.statChipText}>🔥 {streak}</Text>
          </View>
          <View style={[styles.statChip, styles.statChipXp]}>
            <Text style={styles.statChipText}>⚡ {totalXp}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              accountName
                ? `Account: ${accountName}`
                : 'Sign in or create account'
            }
            onPress={onOpenAccount}
            style={styles.accountButton}>
            <Text style={styles.accountButtonText}>
              {accountName ? accountInitials(accountName) : '👤'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <DailyGoalCard
          completed={todayCompleted}
          goal={dailyGoal}
          dateKey={todayKey}
        />
      </View>

      <View style={styles.heroCard}>
        {remindedExercise ? (
          <Text style={styles.heroSubtitle}>From your reminder</Text>
        ) : null}
        <Text style={styles.heroTitle}>
          {remindedExercise?.name ?? heroTitle}
        </Text>
        <Text style={styles.heroSubtitle}>
          {remindedExercise
            ? `${Math.max(
                1,
                Math.round(
                  (remindedDurationSeconds ??
                    remindedExercise.durationMinutes * 60) / 60,
                ),
              )} min · Ready when you are.`
            : 'A few minutes of movement resets your body and your focus.'}
        </Text>
        <Button
          label={
            remindedExercise
              ? `Start ${remindedExercise.name}`
              : 'Start a break'
          }
          accessibilityLabel={
            remindedExercise
              ? `Start reminded exercise: ${remindedExercise.name}`
              : 'Start a random movement break'
          }
          variant="gold"
          onPress={
            remindedExercise && onStartReminder
              ? onStartReminder
              : onStartRandom
          }
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to reminders"
          onPress={onGoToReminders}
          style={styles.reminderLine}>
          <Text style={styles.reminderLineText}>
            {nextReminderMs !== null
              ? `⏰ Next reminder in ${formatMillisAsWait(nextReminderMs)}`
              : hasReminderPlans
              ? '⏰ No upcoming reminders — check your plans'
              : '⏰ Set up hourly reminders →'}
          </Text>
        </Pressable>
      </View>

      <HealthNuggetCard />

      {firstRunPlanReady ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View your first adaptive week"
          onPress={onOpenPlans}
          style={styles.firstRunCard}>
          <Text style={styles.firstRunTitle}>
            Your first adaptive week is ready
          </Text>
          <Text style={styles.firstRunText}>
            Built from your assessment. Tap to review the next 7 days.
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.coachCard}>
        {assessmentSummary ? (
          <Text style={styles.assessmentLine}>Plan: {assessmentSummary}</Text>
        ) : null}
        <View style={styles.coachHeaderRow}>
          <Text style={styles.coachEyebrow}>TODAY’S COACH</Text>
          <View style={styles.coachRemainingPill}>
            <Text style={styles.coachRemainingText}>
              {todaysCoach.remainingSessions} left
            </Text>
          </View>
        </View>
        <Text style={styles.coachTitle}>{todaysCoach.subtitle}</Text>
        <Text style={styles.coachMove}>
          {todaysCoach.exercise
            ? `${todaysCoach.exercise.name} · ${Math.round(
                todaysCoach.durationSeconds / 60,
              )} min`
            : 'Build your exercise library first'}
        </Text>
        <Text style={styles.coachReason}>{todaysCoach.reason}</Text>
        <View style={styles.coachSignalRow}>
          <Text style={styles.coachSignalText}>
            Mission: {activeQuest.title} · {activeQuest.progress}/
            {activeQuest.target}
          </Text>
          <Text
            style={[
              styles.coachSignalText,
              streakRisk && styles.coachSignalRisk,
            ]}>
            {streakRisk
              ? 'Streak at risk — do one now'
              : gamification.streakShield.message}
          </Text>
          <Text style={styles.coachSignalText}>
            Next badge:{' '}
            {nextBadge
              ? `${nextBadge.emoji} ${nextBadge.title}`
              : `Level ${gamification.rank.level + 1}`}{' '}
            · {rankProgress}%
          </Text>
        </View>
        <Button
          label="Start coach pick"
          accessibilityLabel="Start Today’s Coach recommendation"
          disabled={!todaysCoach.exercise}
          onPress={onStartCoach}
        />
      </View>

      <View style={styles.muscleMapSection}>
        {todayMuscleCounts ? (
          <MuscleBodyMap
            onSelectMuscle={onSelectMuscle}
            onOpenWeeklyFocus={onOpenWeeklyFocus}
            weeklyFocusLabel={weeklyFocusLabel}
            counts={todayMuscleCounts}
            plannedCounts={plannedMuscleCounts}
          />
        ) : (
          <Text style={styles.exerciseMeta}>
            {muscleMapError
              ? 'Today’s muscle activity is unavailable. Reopen Home to retry.'
              : 'Loading today’s muscle map…'}
          </Text>
        )}
      </View>

      <Text style={styles.sectionTitle}>Quick picks</Text>
      {suggestions.map(exercise => (
        <Pressable
          key={exercise.id}
          accessibilityRole="button"
          accessibilityLabel={`Start ${exercise.name}`}
          onPress={() => onStartExercise(exercise)}
          style={styles.exerciseCard}>
          <View style={styles.exerciseCardBody}>
            <Text style={styles.exerciseName}>{exercise.name}</Text>
            <Text style={styles.exerciseMeta} numberOfLines={1}>
              {exercise.durationMinutes} min •{' '}
              {exercise.muscleGroups
                .slice(0, 2)
                .map(formatMuscleGroup)
                .join(', ')}
            </Text>
          </View>
          <View style={styles.playBadge}>
            <Text style={styles.playBadgeText}>▶</Text>
          </View>
        </Pressable>
      ))}

      <View style={styles.quickPillRow}>
        <Pill label="🎲 Surprise me" onPress={onStartRandom} />
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    content: {
      paddingBottom: 120,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
    },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      rowGap: spacing.sm,
      marginBottom: spacing.lg,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    brand: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '900',
      letterSpacing: -0.5,
    },
    statChips: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
    },
    statChip: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 34,
      borderRadius: radii.pill,
      borderWidth: 2,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    statChipStreak: {
      backgroundColor: colors.redSoft,
      borderColor: colors.red,
    },
    statChipXp: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
    },
    statChipText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
      lineHeight: 20,
      includeFontPadding: false,
      textAlign: 'center',
      textAlignVertical: 'center',
    },
    accountButton: {
      alignItems: 'center',
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
      borderRadius: 999,
      borderWidth: 2,
      minHeight: 34,
      justifyContent: 'center',
      minWidth: 34,
      paddingHorizontal: 6,
      paddingVertical: 4,
    },
    accountButtonText: {
      color: colors.blueEdge,
      fontSize: 13,
      fontWeight: '900',
      lineHeight: 20,
      includeFontPadding: false,
      textAlign: 'center',
      textAlignVertical: 'center',
    },
    heroCard: {
      backgroundColor: colors.primary,
      borderRadius: radii.xl,
      gap: spacing.md,
      marginBottom: spacing.lg,
      padding: spacing.xl,
    },
    heroTitle: {
      ...type.title,
      color: colors.onAccent,
    },
    heroSubtitle: {
      color: 'rgba(255, 255, 255, 0.9)',
      fontSize: 15,
      fontWeight: '600',
      lineHeight: 22,
    },
    reminderLine: {
      alignSelf: 'center',
    },
    reminderLineText: {
      color: colors.onAccent,
      fontSize: 14,
      fontWeight: '800',
    },
    firstRunCard: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
      borderRadius: radii.xl,
      borderWidth: 2,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    firstRunTitle: {
      color: colors.goldEdge,
      fontSize: 18,
      fontWeight: '900',
    },
    firstRunText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 19,
      marginTop: spacing.xs,
    },
    coachCard: {
      backgroundColor: colors.surface,
      borderColor: colors.blue,
      borderRadius: radii.xl,
      borderWidth: 2,
      gap: spacing.sm,
      marginBottom: spacing.lg,
      padding: spacing.lg,
      shadowColor: colors.blueEdge,
      shadowOffset: {width: 0, height: 6},
      shadowOpacity: 0.12,
      shadowRadius: 12,
    },
    assessmentLine: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '800',
      lineHeight: 17,
    },
    coachHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    coachEyebrow: {
      color: colors.blueEdge,
      fontSize: 12,
      fontWeight: '900',
      letterSpacing: 0.8,
    },
    coachRemainingPill: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
      borderRadius: radii.pill,
      borderWidth: 1,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
    },
    coachRemainingText: {
      color: colors.blueEdge,
      fontSize: 12,
      fontWeight: '900',
    },
    coachTitle: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '900',
      letterSpacing: -0.4,
    },
    coachMove: {
      color: colors.primary,
      fontSize: 16,
      fontWeight: '900',
    },
    coachReason: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
      lineHeight: 20,
    },
    coachSignalRow: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 1,
      gap: 4,
      padding: spacing.md,
    },
    coachSignalText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '800',
      lineHeight: 17,
    },
    coachSignalRisk: {
      color: colors.redEdge,
    },

    card: {
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginBottom: spacing.xl,
      padding: spacing.lg,
    },
    muscleMapSection: {marginBottom: spacing.xl},
    sectionTitle: {
      ...type.heading,
      color: colors.text,
      marginBottom: spacing.md,
    },
    exerciseCard: {
      alignItems: 'center',
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      flexDirection: 'row',
      marginBottom: spacing.md,
      padding: spacing.lg,
    },
    exerciseCardBody: {
      flex: 1,
    },
    exerciseName: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '800',
      marginBottom: 2,
    },
    exerciseMeta: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    playBadge: {
      alignItems: 'center',
      backgroundColor: colors.blue,
      borderColor: colors.blueEdge,
      borderRadius: 999,
      borderWidth: 2,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    playBadgeText: {
      color: colors.onAccent,
      fontSize: 14,
      fontWeight: '900',
    },
    quickPillRow: {
      alignItems: 'center',
      marginTop: spacing.sm,
    },
  });
