import React from 'react';
import {Modal, Pressable, StyleSheet} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {LibraryScreen} from '../src/screens/LibraryScreen';

it('keeps Add exercise 10 points above the bottom tab bar and opens its form', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <LibraryScreen
        exercises={[]}
        mastery={[]}
        onStartExercise={jest.fn()}
        onCreateExercise={jest.fn(async () => undefined)}
      />,
    );
  });
  const button = tree.root
    .findAllByType(Pressable)
    .find(node => node.props.accessibilityLabel === 'Add a new exercise')!;
  expect(StyleSheet.flatten(button.props.style)).toMatchObject({
    position: 'absolute',
    bottom: 10,
    width: 56,
    height: 56,
  });
  act(() => button.props.onPress());
  expect(
    tree.root.findAllByType(Modal).some(modal => modal.props.visible),
  ).toBe(true);
});
