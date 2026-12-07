import React from 'react';
import {Pressable, ScrollView, Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {StatsScreen} from '../src/screens/StatsScreen';
import {buildGamificationSummary} from '../src/services/gamification';

const totals = {streak: 4, totalXp: 240, totalSessions: 12, totalMinutes: 36};
const props = {
  ...totals,
  todayKey: '2026-10-20',
  totalScore: 360,
  week: [],
  dayActivity: [],
  recentSessions: [],
  dailyGoal: 2,
  gamification: buildGamificationSummary({
    ...totals,
    todayCompleted: 1,
    dailyGoal: 2,
    recentSessions: [],
    dayActivity: [],
  }),

  signedIn: true,
  onChangeDailyGoal: jest.fn(),
  onOpenLeaderboard: jest.fn(),
};
const labels = ['Total XP', 'Breaks done', 'Minutes moved', 'Day streak'];
const text = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map(node => React.Children.toArray(node.props.children).join(''));
const toggle = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Pressable)
    .find(node => node.props.accessibilityLabel === 'Progress overview')!;
function create() {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<StatsScreen {...props} />);
  });
  return tree;
}

it('places all four metrics directly below the title and above leaderboards', () => {
  const tree = create();
  const children = tree.root
    .findByType(ScrollView)
    .props.children.filter(Boolean);
  expect(children[0].props.children).toBe('Your progress');
  expect(children[1].props.testID).toBe('progress-overview');
  expect(children[2].props.accessibilityLabel).toBe('Open leaderboards');
  for (const label of labels) {
    expect(text(tree).filter(value => value === label)).toHaveLength(1);
  }
  expect(toggle(tree).props.accessibilityState).toEqual({expanded: true});
});

it('collapses to Progress overview and expands without hiding other sections', () => {
  const tree = create();
  act(() => toggle(tree).props.onPress());
  expect(toggle(tree).props.accessibilityState).toEqual({expanded: false});
  expect(text(tree)).toContain('Progress overview');
  expect(text(tree)).toContain('Daily goal');
  expect(text(tree)).toContain('Recent activity');
  for (const label of labels) {
    expect(text(tree)).not.toContain(label);
  }
  act(() => toggle(tree).props.onPress());
  for (const label of labels) {
    expect(text(tree)).toContain(label);
  }
  expect(text(tree)).toEqual(
    expect.arrayContaining(['⚡ 240', '✅ 12', '⏱ 36', '🔥 4']),
  );
});

it('shows current totals, including zero, after updating while collapsed', () => {
  const tree = create();
  act(() => toggle(tree).props.onPress());
  act(() =>
    tree.update(
      <StatsScreen
        {...props}
        totalXp={300}
        totalSessions={15}
        totalMinutes={45}
        streak={0}
      />,
    ),
  );
  expect(toggle(tree).props.accessibilityState.expanded).toBe(false);
  act(() => toggle(tree).props.onPress());
  expect(text(tree)).toEqual(
    expect.arrayContaining(['⚡ 300', '✅ 15', '⏱ 45', '🔥 0']),
  );
});
