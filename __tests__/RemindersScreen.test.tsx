import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {RemindersScreen} from '../src/screens/RemindersScreen';
import type {Exercise, ReminderPlan} from '../src/models';

const exercises = ['Alpha', 'Beta', 'Gamma'].map(
  name => ({id: name, name, durationMinutes: 2} as Exercise),
);
const save = jest.fn(async () => undefined);
function render(plans: ReminderPlan[] = []) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <RemindersScreen
        plans={plans}
        exercises={exercises}
        notificationsAvailable
        onSavePlan={save}
        onTogglePlan={jest.fn()}
        onDeletePlan={jest.fn()}
      />,
    );
  });
  return tree!;
}
async function press(
  tree: renderer.ReactTestRenderer,
  accessibilityLabel: string,
) {
  await act(async () => {
    await tree.root.findAllByProps({accessibilityLabel})[0].props.onPress();
  });
}
beforeEach(() => save.mockClear());

it('saves a selected list in selection order and ordered delivery mode', async () => {
  const tree = render();
  await press(tree, 'Create a new reminder');
  await press(tree, 'Choose Beta');
  await press(tree, 'Choose Alpha');
  await press(tree, 'Ordered delivery');
  await press(tree, 'Save reminder');
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({exerciseIds: ['Beta', 'Alpha'], mode: 'ordered'}),
  );
  expect(
    tree.root.findAllByProps({accessibilityLabel: 'Create a new reminder'})
      .length,
  ).toBeGreaterThan(0);
});

it('edits a persisted list without creating a new reminder or enabling a paused one', async () => {
  const plan: ReminderPlan = {
    id: 'saved',
    label: 'Lunch',
    intervalMinutes: 60,
    startTime: '12:00',
    endTime: '14:00',
    days: [1],
    enabled: false,
    mode: 'ordered',
    exerciseIds: ['Beta', 'Alpha'],
    createdAt: '2026-07-06',
    updatedAt: '2026-07-06',
  };
  const tree = render([plan]);
  await press(tree, 'Edit reminder Lunch');
  expect(
    tree.root.findAllByProps({accessibilityLabel: 'Choose Beta'})[0].props
      .accessibilityState.selected,
  ).toBe(true);
  await press(tree, 'Choose Beta');
  await press(tree, 'Choose Gamma');
  await press(tree, 'Random delivery');
  await press(tree, 'Save reminder');
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({
      id: 'saved',
      enabled: false,
      exerciseIds: ['Alpha', 'Gamma'],
      mode: 'random',
    }),
  );
});

it('rejects empty lists and keeps the form open', async () => {
  const tree = render();
  await press(tree, 'Create a new reminder');
  await press(tree, 'Save reminder');
  expect(save).not.toHaveBeenCalled();
  expect(JSON.stringify(tree.toJSON())).toContain(
    'Pick at least one exercise.',
  );
});

it('rejects reversed time windows instead of saving a reminder that never fires', async () => {
  const tree = render();
  await press(tree, 'Create a new reminder');
  await press(tree, 'Choose Alpha');
  act(() =>
    tree.root
      .findAllByProps({accessibilityLabel: 'Window end time'})[0]
      .props.onChangeText('08:00'),
  );
  await press(tree, 'Save reminder');
  expect(save).not.toHaveBeenCalled();
  expect(JSON.stringify(tree.toJSON())).toContain(
    'End time must be at or after start time.',
  );
});

it('keeps choices after a save error and resets them after cancel/new', async () => {
  const tree = render();
  await press(tree, 'Create a new reminder');
  await press(tree, 'Choose Beta');
  save.mockRejectedValueOnce(new Error('Storage unavailable'));
  await press(tree, 'Save reminder');
  expect(JSON.stringify(tree.toJSON())).toContain('Storage unavailable');
  expect(
    tree.root.findAllByProps({accessibilityLabel: 'Choose Beta'})[0].props
      .accessibilityState.selected,
  ).toBe(true);
  await press(tree, 'Cancel new reminder');
  await press(tree, 'Create a new reminder');
  expect(
    tree.root.findAllByProps({accessibilityLabel: 'Choose Beta'})[0].props
      .accessibilityState.selected,
  ).toBe(false);
});

it('opens legacy single-exercise plans as a one-item ordered list', async () => {
  const tree = render([
    {
      id: 'legacy',
      label: 'Legacy',
      intervalMinutes: 60,
      startTime: '09:00',
      endTime: '17:00',
      days: [1],
      enabled: true,
      mode: 'exercise',
      exerciseId: 'Beta',
      createdAt: '2026-07-06',
      updatedAt: '2026-07-06',
    },
  ]);
  await press(tree, 'Edit reminder Legacy');
  await press(tree, 'Save reminder');
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({
      id: 'legacy',
      exerciseIds: ['Beta'],
      mode: 'ordered',
    }),
  );
});
