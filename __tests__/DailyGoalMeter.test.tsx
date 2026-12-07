import React from 'react';
import renderer from 'react-test-renderer';
import {StyleSheet, Text} from 'react-native';
import {DailyGoalMeter} from '../src/components/DailyGoalMeter';
const text = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map(n => n.props.children)
    .flat(Infinity)
    .join('');
it('keeps counting above the goal and fills the next layer', () => {
  const tree = renderer.create(<DailyGoalMeter completed={3} goal={2} />);
  expect(text(tree)).toContain('3 / 2 breaks');
  expect(
    StyleSheet.flatten(
      tree.root.findByProps({testID: 'daily-goal-layer'}).props.style,
    ).width,
  ).toBe('50%');
  tree.unmount();
});
it('changes colour and increases glow at double, triple and quadruple goals', () => {
  const colours: string[] = [];
  const glows: number[] = [];
  for (const completed of [4, 6, 8]) {
    const tree = renderer.create(
      <DailyGoalMeter completed={completed} goal={2} />,
    );
    const bar = tree.root.findByProps({testID: 'daily-goal-bar'});
    const style = StyleSheet.flatten(bar.props.style);
    colours.push(style.backgroundColor);
    glows.push(style.shadowRadius);
    expect(text(tree)).toContain(`${completed / 2}× daily goal`);
    expect(bar.props.accessibilityValue.text).toContain(`${completed} of 2`);
    tree.unmount();
  }
  expect(new Set(colours).size).toBe(3);
  expect(glows[1]).toBeGreaterThan(glows[0]);
  expect(glows[2]).toBeGreaterThan(glows[1]);
});
it('handles zero, invalid goals and achievements beyond quadruple without overflow', () => {
  for (const [completed, goal] of [
    [0, 2],
    [1, 0],
    [12, 2],
    [NaN, NaN],
  ]) {
    const tree = renderer.create(
      <DailyGoalMeter completed={completed} goal={goal} />,
    );
    const bar = tree.root.findByProps({testID: 'daily-goal-bar'});
    expect(bar.props.accessibilityValue.now).toBeGreaterThanOrEqual(0);
    expect(bar.props.accessibilityValue.now).toBeLessThanOrEqual(100);
    if (completed === 12) {
      expect(text(tree)).toContain('12 / 2 breaks');
    }
    tree.unmount();
  }
});
