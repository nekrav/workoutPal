import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {HomeScreen} from '../src/screens/HomeScreen';

jest.mock('../src/components/HealthNuggetCard', () => ({HealthNuggetCard: () => null}));
import type {MuscleActivityCounts} from '../src/models';
import {buildGamificationSummary} from '../src/services/gamification';

jest.mock('../src/components/DailyGoalCard', () => ({
  DailyGoalCard: () => null,
}));
jest.mock('../src/components/MuscleBodyMap', () => ({
  MuscleBodyMap: () => null,
}));

it.each([
  {accountName: null, initials: '👤', streak: 0, totalXp: 0},
  {accountName: 'Vlad', initials: 'V', streak: 1000, totalXp: 123456},
  {accountName: 'Vlad Admin', initials: 'VA', streak: 4, totalXp: 240},
])(
  'centers all header bubbles for $accountName / $totalXp XP',
  ({accountName, initials, streak, totalXp}) => {
    const onOpenAccount = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HomeScreen
          todayKey="2026-10-20"
          todayMuscleCounts={null}
          plannedMuscleCounts={{} as MuscleActivityCounts}
          muscleMapError={false}
          streak={streak}
          totalXp={totalXp}
          todayCompleted={0}
          dailyGoal={2}
          nextReminderMs={null}
          hasReminderPlans={false}
          suggestions={[]}
          todaysCoach={{
            exercise: null,
            durationSeconds: 60,
            title: '',
            subtitle: '',
            reason: '',
            remainingSessions: 2,
            planLabel: '',
          }}
          gamification={buildGamificationSummary({
            streak,
            totalXp,
            totalSessions: 0,
            totalMinutes: 0,
            todayCompleted: 0,
            dailyGoal: 2,
            recentSessions: [],
            dayActivity: [],
          })}
          accountName={accountName}
          onStartRandom={jest.fn()}
          onStartExercise={jest.fn()}
          onStartCoach={jest.fn()}
          onOpenPlans={jest.fn()}
          onGoToReminders={jest.fn()}
          onOpenAccount={onOpenAccount}
        />,
      );
    });
    for (const label of [`🔥 ${streak}`, `⚡ ${totalXp}`, initials]) {
      const node = tree.root
        .findAllByType(Text)
        .find(
          item =>
            React.Children.toArray(item.props.children).join('') === label,
        )!;
      expect(node).toBeDefined();
      expect(StyleSheet.flatten(node.props.style)).toMatchObject({
        lineHeight: 20,
        includeFontPadding: false,
        textAlign: 'center',
        textAlignVertical: 'center',
      });
      let bubble = node.parent;
      while (bubble && !StyleSheet.flatten(bubble.props.style)?.borderWidth) {
        bubble = bubble.parent;
      }
      const style = StyleSheet.flatten(bubble!.props.style);
      expect(style).toMatchObject({
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 34,
        paddingVertical: 4,
      });
      expect(style.height).toBeUndefined();
    }
    const account = tree.root
      .findAllByType(Pressable)
      .find(
        node =>
          node.props.accessibilityLabel ===
          (accountName
            ? `Account: ${accountName}`
            : 'Sign in or create account'),
      )!;
    act(() => account.props.onPress());
    expect(onOpenAccount).toHaveBeenCalledTimes(1);
  },
);
