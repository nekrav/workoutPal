import React from 'react';
import {NativeModules, Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';

import {VideoShareCard} from '../src/components/VideoShareCard';
import {cancelVideoShare, startVideoShare} from '../src/services/videoSharing';

const nativeStart = jest.fn();
const nativeCancel = jest.fn();

beforeEach(() => {
  nativeStart.mockReset();
  nativeCancel.mockReset();
  NativeModules.RepBreakVideoShare = {
    start: nativeStart,
    cancel: nativeCancel,
  };
});

it('passes branded export copy to the native module', async () => {
  nativeStart.mockResolvedValue({
    status: 'shared',
    outputUri: 'file:///clip.mp4',
  });

  await expect(startVideoShare()).resolves.toEqual({
    status: 'shared',
    outputUri: 'file:///clip.mp4',
  });
  expect(nativeStart).toHaveBeenCalledWith({
    brandText: 'RepBreak',
    chooserTitle: 'Share your RepBreak video',
    saveLocally: false,
  });
});

it('surfaces cancellation errors without an unhandled rejection', async () => {
  nativeStart.mockReturnValue(new Promise(() => {}));
  nativeCancel.mockRejectedValue(new Error('Unable to cancel export.'));
  const tree = renderer.create(<VideoShareCard />);
  act(() => {
    tree.root
      .findByProps({accessibilityLabel: 'Create branded workout video'})
      .props.onPress();
  });
  await act(async () => {
    await tree.root
      .findByProps({accessibilityLabel: 'Cancel video export'})
      .props.onPress();
  });
  expect(
    tree.root.findAllByType(Text).flatMap(node => node.props.children),
  ).toContain('Unable to cancel export.');
});

it('lets the user opt into saving locally before sharing', async () => {
  nativeStart.mockResolvedValue({status: 'shared', savedLocally: true});
  const tree = renderer.create(<VideoShareCard />);
  const checkbox = tree.root.findByProps({accessibilityRole: 'checkbox'});
  expect(checkbox.props.accessibilityState.checked).toBe(false);
  act(() => checkbox.props.onPress());
  expect(checkbox.props.accessibilityState.checked).toBe(true);
  await act(async () => {
    tree.root
      .findByProps({accessibilityLabel: 'Create branded workout video'})
      .props.onPress();
  });
  expect(nativeStart).toHaveBeenCalledWith(
    expect.objectContaining({saveLocally: true}),
  );
  expect(
    tree.root
      .findAllByType(Text)
      .flatMap(node => node.props.children)
      .join(' '),
  ).toContain('Saved to Photos');
});

it('reports a saved copy even when the user cancels the share sheet', async () => {
  nativeStart.mockResolvedValue({status: 'cancelled', savedLocally: true});
  const tree = renderer.create(<VideoShareCard />);
  await act(async () => {
    tree.root
      .findByProps({accessibilityLabel: 'Create branded workout video'})
      .props.onPress();
  });
  expect(
    tree.root.findAllByType(Text).flatMap(node => node.props.children),
  ).toContain('Saved to Photos. Sharing cancelled.');
});

it('locks the save option during export and permits sharing without saving', async () => {
  nativeStart.mockReturnValue(new Promise(() => {}));
  const tree = renderer.create(<VideoShareCard />);
  const checkbox = tree.root.findByProps({accessibilityRole: 'checkbox'});
  act(() => checkbox.props.onPress());
  act(() => checkbox.props.onPress());
  act(() => {
    tree.root
      .findByProps({accessibilityLabel: 'Create branded workout video'})
      .props.onPress();
  });
  expect(nativeStart).toHaveBeenCalledWith(
    expect.objectContaining({saveLocally: false}),
  );
  expect(checkbox.props.disabled).toBe(true);
});

it('forwards export cancellation', async () => {
  nativeCancel.mockResolvedValue(null);
  await cancelVideoShare();
  expect(nativeCancel).toHaveBeenCalledTimes(1);
});

it('shows accurate share-sheet completion copy and blocks duplicate starts', async () => {
  let finish: ((value: unknown) => void) | undefined;
  nativeStart.mockReturnValue(new Promise(resolve => (finish = resolve)));
  const tree = renderer.create(<VideoShareCard />);
  const button = tree.root.findByProps({
    accessibilityLabel: 'Create branded workout video',
  });

  act(() => {
    button.props.onPress();
    button.props.onPress();
  });
  expect(nativeStart).toHaveBeenCalledTimes(1);
  expect(
    tree.root.findAllByType(Text).flatMap(node => node.props.children),
  ).toContain('Preparing video…');

  await act(async () => {
    finish?.({status: 'shared', outputUri: 'file:///clip.mp4'});
  });
  const copy = tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat(Infinity)
    .join(' ');
  expect(copy).toContain('Share sheet opened');
  expect(copy).toContain('complete the post in the app you chose');
  expect(copy).not.toContain('posted');
});

it('treats picker cancellation as expected and surfaces native errors', async () => {
  nativeStart.mockResolvedValueOnce({status: 'cancelled'});
  const cancelled = renderer.create(<VideoShareCard />);
  await act(async () => {
    cancelled.root
      .findByProps({accessibilityLabel: 'Create branded workout video'})
      .props.onPress();
  });
  expect(
    cancelled.root.findAllByType(Text).flatMap(node => node.props.children),
  ).toContain('Video sharing cancelled.');

  nativeStart.mockRejectedValueOnce({
    code: 'E_PERMISSION',
    message: 'Camera access was denied.',
  });
  const failed = renderer.create(<VideoShareCard />);
  await act(async () => {
    failed.root
      .findByProps({accessibilityLabel: 'Create branded workout video'})
      .props.onPress();
  });
  expect(
    failed.root.findAllByType(Text).flatMap(node => node.props.children),
  ).toContain('Camera access was denied.');
});
