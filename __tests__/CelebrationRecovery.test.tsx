import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Pressable, TextInput, Text} from 'react-native';
import {CelebrationScreen} from '../src/screens/CelebrationScreen';
const props = {
  exerciseName: 'Push-Up',
  xp: 12,
  bonus: false,
  score: 10,
  streak: 1,
  todayCompleted: 1,
  dailyGoal: 2,
};
const button = (t: renderer.ReactTestRenderer) =>
  t.root
    .findAllByType(Pressable)
    .find(n => n.props.accessibilityLabel === 'Save recovery check-in')!;

it('does not show a watch-ad reward when the optional placement is absent', async () => {
  let t!: renderer.ReactTestRenderer;
  await act(async () => {
    t = renderer.create(
      <CelebrationScreen {...props} onContinue={jest.fn()} />,
    );
  });
  expect(
    t.root
      .findAllByType(Pressable)
      .some(n => n.props.accessibilityLabel?.includes('watching an ad')),
  ).toBe(false);
  act(() => t.unmount());
});

it('saves reps and recovery then continues, without a separate Continue button', async () => {
  const save = jest.fn(async () => {}),
    next = jest.fn();
  let t!: renderer.ReactTestRenderer;
  await act(async () => {
    t = renderer.create(
      <CelebrationScreen
        {...props}
        onRecoveryCheckIn={save}
        onContinue={next}
      />,
    );
  });
  expect(
    t.root
      .findAllByType(Pressable)
      .some(n => n.props.accessibilityLabel === 'Continue to home'),
  ).toBe(false);
  act(() => t.root.findByType(TextInput).props.onChangeText('24'));
  await act(async () => {
    await button(t).props.onPress();
  });
  expect(save).toHaveBeenCalledWith({
    painLevel: 'none',
    energyLevel: 'same',
    quantity: 24,
  });
  expect(next).toHaveBeenCalledTimes(1);
  act(() => t.unmount());
});
it('saves a blank quantity once even when Save is tapped twice', async () => {
  let resolve!: () => void;
  const save = jest.fn(
    () =>
      new Promise<void>(done => {
        resolve = done;
      }),
  );
  const next = jest.fn();
  let t!: renderer.ReactTestRenderer;
  await act(async () => {
    t = renderer.create(
      <CelebrationScreen
        {...props}
        onRecoveryCheckIn={save}
        onContinue={next}
      />,
    );
  });
  let first!: Promise<void>;
  act(() => {
    const press = button(t).props.onPress;
    first = press();
    press();
  });
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith({
    quantity: null,
    painLevel: 'none',
    energyLevel: 'same',
  });
  expect(next).not.toHaveBeenCalled();
  await act(async () => {
    resolve();
    await first;
  });
  expect(next).toHaveBeenCalledTimes(1);
  act(() => t.unmount());
});

it('rejects invalid reps and keeps the check-in open when storage fails', async () => {
  const save = jest.fn(async () => {
      throw new Error('Storage unavailable');
    }),
    next = jest.fn();
  let t!: renderer.ReactTestRenderer;
  await act(async () => {
    t = renderer.create(
      <CelebrationScreen
        {...props}
        onRecoveryCheckIn={save}
        onContinue={next}
      />,
    );
  });
  act(() => t.root.findByType(TextInput).props.onChangeText('-2'));
  await act(async () => {
    await button(t).props.onPress();
  });
  expect(save).not.toHaveBeenCalled();
  act(() => t.root.findByType(TextInput).props.onChangeText('12'));
  await act(async () => {
    await button(t).props.onPress();
  });
  expect(next).not.toHaveBeenCalled();
  expect(
    t.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .flat()
      .join(' '),
  ).toContain('Storage unavailable');
  act(() => t.unmount());
});
