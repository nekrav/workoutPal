import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';

import {Pill} from '../components/Pill';
import type {DayActivity, SessionLog} from '../models';
import type {GamificationSummary} from '../services/gamification';

import type {WeekDayOverview} from '../services/stats';
import {
  buildWorkoutDayDetail,
  buildWorkoutHistoryCalendar,
} from '../services/workoutHistory';
import {
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';
import {formatCountdown} from '../utils/format';

type StatsScreenProps = {
  todayKey: string;
  streak: number;
  totalXp: number;
  totalScore: number;
  totalSessions: number;
  totalMinutes: number;
  week: WeekDayOverview[];
  dayActivity: DayActivity[];
  recentSessions: SessionLog[];
  dailyGoal: number;
  gamification: GamificationSummary;

  signedIn: boolean;
  onChangeDailyGoal: (goal: number) => void;
  onOpenLeaderboard: () => void;
};

const goalOptions = [2, 3, 4, 6];

/** Progress screen: streak week, chunky stat tiles, and the session journal. */
export function StatsScreen({
  todayKey,
  streak,
  totalXp,
  totalScore,
  totalSessions,
  totalMinutes,
  week,
  dayActivity,
  recentSessions,
  dailyGoal,
  gamification,

  signedIn,
  onChangeDailyGoal,
  onOpenLeaderboard,
}: StatsScreenProps): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [overviewExpanded, setOverviewExpanded] = useState(true);
  const calendarDays = useMemo(
    () => buildWorkoutHistoryCalendar({todayKey, dayActivity, dailyGoal}),
    [todayKey, dayActivity, dailyGoal],
  );
  const selectedDetail = useMemo(
    () =>
      buildWorkoutDayDetail({
        dateKey: selectedDateKey,
        dayActivity,
        recentSessions,
        dailyGoal,
      }),
    [selectedDateKey, dayActivity, recentSessions, dailyGoal],
  );

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Your progress</Text>

      <View style={styles.overview} testID="progress-overview">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Progress overview"
          accessibilityState={{expanded: overviewExpanded}}
          accessibilityHint="Show or hide your XP, breaks, minutes and streak"
          onPress={() => setOverviewExpanded(expanded => !expanded)}
          style={styles.overviewHeader}>
          <Text style={styles.overviewTitle}>Progress overview</Text>
          <Text style={styles.overviewChevron} accessible={false}>
            {overviewExpanded ? '▾' : '▸'}
          </Text>
        </Pressable>
        {overviewExpanded ? (
          <View style={styles.tileGrid}>
            <View style={[styles.tile, styles.tileGold]}>
              <Text style={styles.tileValue}>⚡ {totalXp}</Text>
              <Text style={styles.tileLabel}>Total XP</Text>
            </View>
            <View style={[styles.tile, styles.tileGreen]}>
              <Text style={styles.tileValue}>✅ {totalSessions}</Text>
              <Text style={styles.tileLabel}>Breaks done</Text>
            </View>
            <View style={[styles.tile, styles.tileBlue]}>
              <Text style={styles.tileValue}>⏱ {totalMinutes}</Text>
              <Text style={styles.tileLabel}>Minutes moved</Text>
            </View>
            <View style={[styles.tile, styles.tileRed]}>
              <Text style={styles.tileValue}>🔥 {streak}</Text>
              <Text style={styles.tileLabel}>Day streak</Text>
            </View>
          </View>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open leaderboards"
        onPress={onOpenLeaderboard}
        style={styles.leaderboardTeaser}>
        <Text style={styles.leaderboardEmoji}>🏆</Text>
        <View style={styles.leaderboardBody}>
          <Text style={styles.leaderboardTitle}>
            {totalScore.toLocaleString()} points
          </Text>
          <Text style={styles.leaderboardText}>
            {signedIn
              ? 'See where you rank on the leaderboards →'
              : 'Sign in on the leaderboards to claim your rank →'}
          </Text>
        </View>
        <Text style={styles.leaderboardChevron}>›</Text>
      </Pressable>

      <View style={styles.weekCard}>
        <Text style={styles.weekTitle}>🔥 {streak}-day streak</Text>
        <View style={styles.weekRow}>
          {week.map(day => (
            <View key={day.dateKey} style={styles.weekDay}>
              <View
                style={[
                  styles.weekDot,
                  day.completedCount > 0 && styles.weekDotActive,
                  day.isToday && styles.weekDotToday,
                ]}>
                <Text
                  style={[
                    styles.weekDotText,
                    day.completedCount > 0 && styles.weekDotTextActive,
                  ]}>
                  {day.completedCount > 0 ? '✓' : ''}
                </Text>
              </View>
              <Text
                style={[
                  styles.weekDayLetter,
                  day.isToday && styles.weekDayLetterToday,
                ]}>
                {day.weekdayLetter}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.historyCard}>
        <View style={styles.historyHeaderRow}>
          <View>
            <Text style={styles.historyEyebrow}>WORKOUT HISTORY</Text>
            <Text style={styles.historyTitle}>Last 4 weeks</Text>
          </View>
          <Text style={styles.historyToday}>Today</Text>
        </View>
        <View style={styles.calendarGrid}>
          {calendarDays.map(day => {
            const selected = day.dateKey === selectedDateKey;
            const active = day.completedCount > 0;

            return (
              <Pressable
                key={day.dateKey}
                accessibilityRole="button"
                accessibilityLabel={`${day.dateKey}: ${day.completedCount} completed workouts`}
                onPress={() => setSelectedDateKey(day.dateKey)}
                style={[
                  styles.calendarDay,
                  active && styles.calendarDayActive,
                  day.goalMet && styles.calendarDayGoalMet,
                  day.isToday && styles.calendarDayToday,
                  selected && styles.calendarDaySelected,
                ]}>
                <Text
                  style={[
                    styles.calendarWeekday,
                    active && styles.calendarTextActive,
                  ]}>
                  {day.weekdayLetter}
                </Text>
                <Text
                  style={[
                    styles.calendarDate,
                    active && styles.calendarTextActive,
                  ]}>
                  {day.dayOfMonth}
                </Text>
                <Text
                  style={[
                    styles.calendarCount,
                    active && styles.calendarTextActive,
                  ]}>
                  {active ? day.completedCount : '·'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.dayDetailCard}>
          <Text style={styles.dayDetailTitle}>{selectedDetail.dateKey}</Text>
          <View style={styles.dayMetricRow}>
            <Text style={styles.dayMetric}>
              ✅ {selectedDetail.completedCount}/{dailyGoal}
            </Text>
            <Text style={styles.dayMetric}>
              ⏱ {formatCountdown(selectedDetail.activeSeconds)}
            </Text>
            <Text style={styles.dayMetric}>⚡ {selectedDetail.xp} XP</Text>
          </View>
          {selectedDetail.sessions.length === 0 ? (
            <Text style={styles.dayEmptyText}>
              No sessions logged this day.
            </Text>
          ) : (
            selectedDetail.sessions.map(session => (
              <View key={session.id} style={styles.daySessionRow}>
                <Text style={styles.daySessionStatus}>
                  {session.status === 'completed' ? '✓' : '–'}
                </Text>
                <View style={styles.daySessionBody}>
                  <Text style={styles.daySessionName}>
                    {session.exerciseName}
                  </Text>
                  <Text style={styles.daySessionMeta}>
                    {formatCountdown(session.actualSeconds)} · +{session.xp} XP
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      <View style={styles.levelCard}>
        <View style={styles.levelHeaderRow}>
          <View>
            <Text style={styles.levelEyebrow}>PLAYER LEVEL</Text>
            <Text style={styles.levelTitle}>
              Level {gamification.rank.level} · {gamification.rank.title}
            </Text>
          </View>
          <Text style={styles.levelXp}>{totalXp} XP</Text>
        </View>
        <View style={styles.levelTrack}>
          <View
            style={[
              styles.levelFill,
              {width: `${Math.round(gamification.rank.progress * 100)}%`},
            ]}
          />
        </View>
        <Text style={styles.levelHint}>
          {gamification.rank.currentLevelXp}/{gamification.rank.nextLevelXp} XP
          to next level
        </Text>
      </View>

      <View style={styles.questCard}>
        <Text style={styles.sectionTitle}>Daily quests</Text>
        {gamification.quests.map(quest => (
          <View key={quest.id} style={styles.questRow}>
            <Text style={styles.questStatus}>{quest.complete ? '✓' : '○'}</Text>
            <View style={styles.questBody}>
              <Text style={styles.questTitle}>{quest.title}</Text>
              <Text style={styles.questMeta}>
                {quest.progress}/{quest.target} · +{quest.xpReward} XP
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.badgeCard}>
        <Text style={styles.sectionTitle}>Badges</Text>
        <View style={styles.badgeGrid}>
          {gamification.badges.map(badge => (
            <View
              key={badge.id}
              style={[styles.badgeTile, !badge.unlocked && styles.badgeLocked]}>
              <Text style={styles.badgeEmoji}>{badge.emoji}</Text>
              <Text style={styles.badgeTitle}>{badge.title}</Text>
              <Text style={styles.badgeText}>{badge.description}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.shieldText}>
          🛡 {gamification.streakShield.message}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Daily goal</Text>
      <Text style={styles.sectionHint}>
        How many movement breaks make a good day?
      </Text>
      <View style={styles.goalRow}>
        {goalOptions.map(option => (
          <Pill
            key={option}
            label={`${option} breaks`}
            accessibilityLabel={`Set daily goal to ${option} breaks`}
            selected={dailyGoal === option}
            onPress={() => onChangeDailyGoal(option)}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle}>Recent activity</Text>
      {recentSessions.length === 0 ? (
        <Text style={styles.emptyText}>
          Your finished breaks will show up here. Time for the first one?
        </Text>
      ) : (
        recentSessions.map(session => (
          <View key={session.id} style={styles.sessionRow}>
            <View
              style={[
                styles.sessionBadge,
                session.status !== 'completed' && styles.sessionBadgeStopped,
              ]}>
              <Text style={styles.sessionBadgeText}>
                {session.status === 'completed' ? '✓' : '–'}
              </Text>
            </View>
            <View style={styles.sessionBody}>
              <Text style={styles.sessionName}>{session.exerciseName}</Text>
              <Text style={styles.sessionMeta}>
                {session.logDate} · {formatCountdown(session.actualSeconds)}
              </Text>
            </View>
            <Text style={styles.sessionXp}>+{session.xp} XP</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    content: {
      paddingBottom: 140,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
    },
    title: {
      ...type.hero,
      color: colors.text,
      marginBottom: spacing.lg,
    },
    leaderboardTeaser: {
      alignItems: 'center',
      backgroundColor: colors.purpleSoft,
      borderColor: colors.purple,
      borderRadius: radii.lg,
      borderWidth: 2,
      flexDirection: 'row',
      gap: spacing.md,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    leaderboardEmoji: {
      fontSize: 28,
    },
    leaderboardBody: {
      flex: 1,
    },
    leaderboardTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '800',
      marginBottom: 2,
    },
    leaderboardText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '500',
      lineHeight: 18,
    },
    leaderboardChevron: {
      color: colors.textMuted,
      fontSize: 24,
      fontWeight: '800',
    },
    weekCard: {
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    weekTitle: {
      ...type.heading,
      color: colors.text,
      marginBottom: spacing.md,
    },
    weekRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    weekDay: {
      alignItems: 'center',
      gap: spacing.xs,
    },
    weekDot: {
      alignItems: 'center',
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 2,
      height: 36,
      justifyContent: 'center',
      width: 36,
    },
    weekDotActive: {
      backgroundColor: colors.gold,
      borderColor: colors.goldEdge,
    },
    weekDotToday: {
      borderColor: colors.blue,
    },
    weekDotText: {
      color: colors.textMuted,
      fontSize: 14,
      fontWeight: '900',
    },
    weekDotTextActive: {
      color: colors.onAccent,
    },
    weekDayLetter: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '800',
    },
    weekDayLetterToday: {
      color: colors.blue,
    },
    historyCard: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    historyHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    historyEyebrow: {
      color: colors.blueEdge,
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 0.8,
      marginBottom: 2,
    },
    historyTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '900',
    },
    historyToday: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '900',
    },
    calendarGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
      marginBottom: spacing.md,
    },
    calendarDay: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: 2,
      flexBasis: '12.1%',
      flexGrow: 1,
      minWidth: 38,
      paddingVertical: spacing.xs,
    },
    calendarDayActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    calendarDayGoalMet: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
    },
    calendarDayToday: {
      borderColor: colors.blue,
    },
    calendarDaySelected: {
      borderColor: colors.purple,
      borderWidth: 3,
    },
    calendarWeekday: {
      color: colors.textMuted,
      fontSize: 9,
      fontWeight: '900',
    },
    calendarDate: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '900',
    },
    calendarCount: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '900',
    },
    calendarTextActive: {
      color: colors.text,
    },
    dayDetailCard: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: 2,
      padding: spacing.md,
    },
    dayDetailTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '900',
      marginBottom: spacing.sm,
    },
    dayMetricRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    dayMetric: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '900',
    },
    dayEmptyText: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '700',
    },
    daySessionRow: {
      alignItems: 'center',
      borderTopColor: colors.border,
      borderTopWidth: 1,
      flexDirection: 'row',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
    },
    daySessionStatus: {
      color: colors.primary,
      fontSize: 16,
      fontWeight: '900',
      width: 18,
    },
    daySessionBody: {
      flex: 1,
    },
    daySessionName: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '900',
    },
    daySessionMeta: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '700',
    },
    levelCard: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    levelHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    levelEyebrow: {
      color: colors.goldEdge,
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 0.8,
      marginBottom: 2,
    },
    levelTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '900',
    },
    levelXp: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '900',
    },
    levelTrack: {
      backgroundColor: colors.surface,
      borderColor: colors.gold,
      borderRadius: radii.pill,
      borderWidth: 2,
      height: 16,
      overflow: 'hidden',
    },
    levelFill: {
      backgroundColor: colors.gold,
      height: '100%',
    },
    levelHint: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '800',
      marginTop: spacing.sm,
    },

    questCard: {
      borderColor: colors.blue,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    questRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.md,
      paddingVertical: spacing.sm,
    },
    questStatus: {
      color: colors.primary,
      fontSize: 22,
      fontWeight: '900',
      width: 26,
    },
    questBody: {
      flex: 1,
    },
    questTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
    },
    questMeta: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    badgeCard: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    badgeGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    badgeTile: {
      backgroundColor: colors.surface,
      borderColor: colors.primary,
      borderRadius: radii.md,
      borderWidth: 2,
      flexBasis: '47%',
      flexGrow: 1,
      padding: spacing.md,
    },
    badgeLocked: {
      borderColor: colors.border,
      opacity: 0.45,
    },
    badgeEmoji: {
      fontSize: 24,
      marginBottom: spacing.xs,
    },
    badgeTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '900',
    },
    badgeText: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
      lineHeight: 15,
    },
    shieldText: {
      color: colors.blueEdge,
      fontSize: 13,
      fontWeight: '800',
      marginTop: spacing.md,
    },
    overview: {
      marginBottom: spacing.lg,
    },
    overviewHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 48,
      padding: spacing.md,
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderWidth: 2,
      borderRadius: radii.lg,
    },
    overviewTitle: {
      ...type.heading,
      color: colors.text,
      flexShrink: 1,
    },
    overviewChevron: {
      color: colors.textSecondary,
      fontSize: 22,
      marginLeft: spacing.sm,
    },
    tileGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.md,
      marginTop: spacing.md,
    },
    tile: {
      borderRadius: radii.lg,
      borderWidth: 2,
      flexBasis: '47%',
      flexGrow: 1,
      padding: spacing.lg,
    },
    tileGold: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
    },
    tileGreen: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    tileBlue: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
    },
    tileRed: {
      backgroundColor: colors.redSoft,
      borderColor: colors.red,
    },
    tileValue: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '900',
      marginBottom: 2,
    },
    tileLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    sectionTitle: {
      ...type.heading,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    sectionHint: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '500',
      marginBottom: spacing.md,
    },
    goalRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginBottom: spacing.xl,
    },
    emptyText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '500',
      lineHeight: 21,
    },
    sessionRow: {
      alignItems: 'center',
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: spacing.md,
      paddingVertical: spacing.md,
    },
    sessionBadge: {
      alignItems: 'center',
      backgroundColor: colors.primary,
      borderRadius: 999,
      height: 28,
      justifyContent: 'center',
      width: 28,
    },
    sessionBadgeStopped: {
      backgroundColor: colors.textMuted,
    },
    sessionBadgeText: {
      color: colors.onAccent,
      fontSize: 13,
      fontWeight: '900',
    },
    sessionBody: {
      flex: 1,
    },
    sessionName: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    sessionMeta: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    sessionXp: {
      color: colors.goldEdge,
      fontSize: 14,
      fontWeight: '900',
    },
  });
