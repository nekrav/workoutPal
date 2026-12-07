import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {MusclePlanModal} from '../src/components/MusclePlanModal';
import type {Exercise} from '../src/models';
const exercises = [
  {id: 'push', name: 'Push up', durationMinutes: 2, muscleGroups: ['chest']},
  {id: 'row', name: 'Row', durationMinutes: 2, muscleGroups: ['back']},
] as Exercise[];
it('opens a filtered exercise picker and adds to the selected day', async () => {
  const onAdd = jest.fn().mockResolvedValue(undefined);
  const tree = renderer.create(
    <MusclePlanModal
      initialGroup="chest"
      todayKey="2026-10-19"
      exercises={exercises}
      plans={[]}
      weeklyFocus={[]}
      onToggleFocus={jest.fn()}
      onAdd={onAdd}
      onClose={jest.fn()}
    />,
  );
  act(() =>
    tree.root
      .findByProps({accessibilityLabel: 'Choose exercises for Chest'})
      .props.onPress(),
  );
  expect(
    tree.root.findAllByProps({accessibilityLabel: 'Add Row'}),
  ).toHaveLength(0);
  act(() =>
    tree.root
      .findByProps({accessibilityLabel: 'Plan for 2026-10-20'})
      .props.onPress(),
  );
  await act(async () => {
    await tree.root
      .findByProps({accessibilityLabel: 'Add Push up'})
      .props.onPress();
  });
  expect(onAdd).toHaveBeenCalledWith(exercises[0], '2026-10-20');
});
it('saves weekly focus without adding an exercise', async () => {
  const onToggleFocus = jest.fn().mockResolvedValue(undefined);
  const onAdd = jest.fn();
  const tree = renderer.create(
    <MusclePlanModal
      initialGroup="chest"
      todayKey="2026-10-19"
      exercises={exercises}
      plans={[]}
      weeklyFocus={[]}
      onToggleFocus={onToggleFocus}
      onAdd={onAdd}
      onClose={jest.fn()}
    />,
  );
  await act(async () => {
    await tree.root
      .findByProps({accessibilityLabel: 'Add Chest to weekly focus'})
      .props.onPress();
  });
  expect(onToggleFocus).toHaveBeenCalledWith('chest');
  expect(onAdd).not.toHaveBeenCalled();
});
