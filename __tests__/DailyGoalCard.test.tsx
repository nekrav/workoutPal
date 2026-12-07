import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Pressable, Text} from 'react-native';
import {DailyGoalCard} from '../src/components/DailyGoalCard';
import {getCompletedSessionsForDate} from '../src/database/workoutDatabase';
jest.mock('../src/database/workoutDatabase', () => ({
  getCompletedSessionsForDate: jest.fn(async () => []),
}));
const text = (t: renderer.ReactTestRenderer) =>
  t.root
    .findAllByType(Text)
    .map(n => n.props.children)
    .flat(Infinity)
    .join('');
it('expands to show completed exercises, reps and duration, then collapses', async () => {
  jest.mocked(getCompletedSessionsForDate).mockResolvedValue([
    {
      id: 's',
      exerciseName: 'Push-Up',
      actualSeconds: 90,
      quantity: 24,
    } as any,
  ]);
  let t!: renderer.ReactTestRenderer;
  await act(async () => {
    t = renderer.create(
      <DailyGoalCard completed={1} goal={2} dateKey="2026-10-20" />,
    );
  });
  expect(text(t)).not.toContain('Push-Up');
  const toggle = () =>
    t.root
      .findAllByType(Pressable)
      .find(n => n.props.accessibilityLabel === 'Toggle daily goal details')!;
  await act(async () => {
    toggle().props.onPress();
  });
  expect(getCompletedSessionsForDate).toHaveBeenCalledWith('2026-10-20');
  expect(text(t)).toContain('Push-Up');
  expect(text(t)).toContain('24 reps');
  expect(text(t)).toContain('1m 30s');
  act(() => toggle().props.onPress());
  expect(text(t)).not.toContain('Push-Up');
  act(() => t.unmount());
});
it('shows an explicit empty state', async () => {
  jest.mocked(getCompletedSessionsForDate).mockResolvedValue([]);
  let t!: renderer.ReactTestRenderer;
  await act(async () => {
    t = renderer.create(
      <DailyGoalCard completed={0} goal={2} dateKey="2026-10-21" />,
    );
  });
  await act(async () => {
    t.root.findAllByType(Pressable)[0].props.onPress();
  });
  expect(text(t)).toContain('No completed exercises today');
  act(() => t.unmount());
});
