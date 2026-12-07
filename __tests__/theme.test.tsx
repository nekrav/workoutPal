import React from 'react';
import {NativeModules, Pressable, Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {ThemeProvider, useTheme} from '../src/theme/ThemeProvider';
import {AppearanceSettings} from '../src/components/AppearanceSettings';
import {Button} from '../src/components/Button';
import {darkColors, colors as lightColors} from '../src/theme/palette';
import {getSetting, setSetting} from '../src/database/workoutDatabase';
jest.mock('../src/database/workoutDatabase', () => ({
  getSetting: jest.fn(),
  setSetting: jest.fn(),
}));
function Probe() {
  const {mode, setMode, colors} = useTheme();
  return (
    <Pressable onPress={() => setMode(mode === 'light' ? 'dark' : 'light')}>
      <Text style={{color: colors.text}}>{mode}</Text>
    </Pressable>
  );
}
beforeEach(() => {
  jest.clearAllMocks();
  (getSetting as jest.Mock).mockResolvedValue(null);
  (setSetting as jest.Mock).mockResolvedValue(undefined);
});
it('updates native iOS appearance after restoring the saved choice', async () => {
  NativeModules.RepBreakAppearance = {setMode: jest.fn()};
  (getSetting as jest.Mock).mockResolvedValue('dark');
  await act(async () => {
    renderer.create(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
  });
  expect(NativeModules.RepBreakAppearance.setMode).toHaveBeenLastCalledWith(
    'dark',
  );
});

it('switches settings and shared button colors live without remounting', async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <ThemeProvider>
        <AppearanceSettings />
        <Button label="Continue" onPress={() => {}} />
      </ThemeProvider>,
    );
  });
  await act(async () => {
    await tree.root
      .findByProps({accessibilityLabel: 'Dark mode'})
      .props.onPress();
  });
  expect(
    tree.root.findByProps({accessibilityLabel: 'Dark mode'}).props
      .accessibilityState.selected,
  ).toBe(true);
  expect(JSON.stringify(tree.toJSON())).toContain(darkColors.surface);
  expect(JSON.stringify(tree.toJSON())).toContain(darkColors.onAccent);
  await act(async () => {
    await tree.root
      .findByProps({accessibilityLabel: 'Light mode'})
      .props.onPress();
  });
  expect(JSON.stringify(tree.toJSON())).toContain(lightColors.surface);
});
it('shows a settings error if the preference cannot be saved', async () => {
  (setSetting as jest.Mock).mockRejectedValue(new Error('Disk full'));
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <ThemeProvider>
        <AppearanceSettings />
      </ThemeProvider>,
    );
  });
  await act(async () => {
    await tree.root
      .findByProps({accessibilityLabel: 'Dark mode'})
      .props.onPress();
  });
  expect(JSON.stringify(tree.toJSON())).toContain(
    'Could not save your appearance',
  );
  expect(
    tree.root.findByProps({accessibilityLabel: 'Light mode'}).props
      .accessibilityState.selected,
  ).toBe(true);
});

it('defaults to light and persists a dark selection', async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
  });
  expect(tree.root.findByType(Text).props.children).toBe('light');
  await act(async () => {
    await tree.root.findByType(Pressable).props.onPress();
  });
  expect(tree.root.findByType(Text).props.children).toBe('dark');
  expect(setSetting).toHaveBeenCalledWith('appearance.mode.v1', 'dark');
});
it('restores dark mode and can return to light', async () => {
  (getSetting as jest.Mock).mockResolvedValue('dark');
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
  });
  expect(tree.root.findByType(Text).props.children).toBe('dark');
  await act(async () => {
    await tree.root.findByType(Pressable).props.onPress();
  });
  expect(tree.root.findByType(Text).props.children).toBe('light');
});
it('does not change theme when persistence fails', async () => {
  (setSetting as jest.Mock).mockRejectedValue(new Error('Disk full'));
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
  });
  await act(async () => {
    await expect(
      tree.root.findByType(Pressable).props.onPress(),
    ).rejects.toThrow('Disk full');
  });
  expect(tree.root.findByType(Text).props.children).toBe('light');
});
