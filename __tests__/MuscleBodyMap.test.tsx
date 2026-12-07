import React from 'react';
import {Text, View} from 'react-native';
import renderer from 'react-test-renderer';
import {MuscleBodyMap} from '../src/components/MuscleBodyMap';
import {summarizeMuscleActivity} from '../src/services/dailyPlans';

it('opens the selected muscle from a long press', () => {
  const onSelectMuscle = jest.fn();
  const tree = renderer.create(
    <MuscleBodyMap
      counts={summarizeMuscleActivity([])}
      onSelectMuscle={onSelectMuscle}
    />,
  );
  const chest = tree.root
    .findAllByProps({accessibilityLabel: 'Chest: 0 completed sessions'})
    .find(node => typeof node.props.onLongPress === 'function');
  expect(chest).toBeDefined();
  chest!.props.onLongPress();
  expect(onSelectMuscle).toHaveBeenCalledWith('chest');
});

it('shows three text groups and status symbols, with worked taking priority', () => {
  const counts = summarizeMuscleActivity([{muscleGroups: ['chest']}]);
  const plannedCounts = summarizeMuscleActivity([
    {muscleGroups: ['chest', 'back']},
  ]);
  const tree = renderer.create(
    <MuscleBodyMap counts={counts} plannedCounts={plannedCounts} />,
  );
  const text = tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat(Infinity)
    .join(' ');
  expect(text).toContain('Today’s muscle map');
  expect(text).toContain('✓ Worked today: Chest');
  expect(text).toContain('◇ Planned today: Back');
  expect(text).toContain('— Unworked: Shoulders');
  expect(text).toContain('Adductors');
  expect(text).toContain('Abductors');
  expect(text).toContain('Forearms');
  const labels = tree.root
    .findAllByType(View)
    .map(node => node.props.accessibilityLabel);
  expect(labels).toContain('Chest: worked today');
  expect(labels).toContain('Back: planned today');
  expect(labels).toContain('Shoulders: unworked today');
  expect(labels).not.toContain('Chest: planned today');
  tree.unmount();
});

it('keeps the existing lifetime session count map when plannedCounts is absent', () => {
  const tree = renderer.create(
    <MuscleBodyMap
      counts={summarizeMuscleActivity([{muscleGroups: ['chest']}])}
    />,
  );
  expect(
    tree.root.findAllByType(View).map(node => node.props.accessibilityLabel),
  ).toContain('Chest: 1 completed sessions');
  tree.unmount();
});
