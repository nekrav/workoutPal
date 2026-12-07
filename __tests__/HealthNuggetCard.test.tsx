import React from 'react';
import {AppState, Linking, Pressable, Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {HealthNuggetCard} from '../src/components/HealthNuggetCard';
import {
  fetchHealthNuggets,
  type HealthNuggetsResponse,
} from '../src/services/api/healthNuggetsApi';

jest.mock('../src/services/api/authApi', () => ({
  AUTH_BASE_URL: 'https://siteclinch.com/demos/repbreak',
}));
jest.mock('../src/services/api/healthNuggetsApi', () => ({
  ...jest.requireActual('../src/services/api/healthNuggetsApi'),
  fetchHealthNuggets: jest.fn(),
}));
const mockFetch = fetchHealthNuggets as jest.MockedFunction<
  typeof fetchHealthNuggets
>;
const fixture: HealthNuggetsResponse = {
  items: [
    {
      id: 'fixture-1',
      title: 'Fixture movement topic',
      body: 'Complete test-only passage, without truncation.',
      category: 'movement',
      sourceName: 'MedlinePlus, National Library of Medicine',
      sourceUrl: 'https://medlineplus.gov/benefitsofexercise.html',
      sourceUpdatedAt: null,
    },
    {
      id: 'fixture-2',
      title: 'Fixture sleep topic',
      body: 'Second complete test-only passage.',
      category: 'sleep',
      sourceName: 'MedlinePlus, National Library of Medicine',
      sourceUrl: 'https://medlineplus.gov/healthysleep.html',
      sourceUpdatedAt: null,
    },
  ],
  fetchedAt: '2026-10-20T12:00:00Z',
  stale: false,
};
let tree: renderer.ReactTestRenderer | undefined;
const texts = () =>
  tree!.root
    .findAllByType(Text)
    .map(node => React.Children.toArray(node.props.children).join(''));
const button = (label: string) =>
  tree!.root
    .findAllByType(Pressable)
    .find(node => node.props.accessibilityLabel === label)!;
async function mount() {
  await act(async () => {
    tree = renderer.create(<HealthNuggetCard />);
  });
}
beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockReset();
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({remove: jest.fn()});
  mockFetch.mockResolvedValue(fixture);
});
afterEach(() => {
  if (tree) {
    act(() => tree!.unmount());
  }
  tree = undefined;
  jest.restoreAllMocks();
});
it('shows a complete sourced tip, cycles cards and opens only its source', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await mount();
  expect(texts()).toContain(fixture.items[0].body);
  expect(texts()).toContain(
    'Source: MedlinePlus, National Library of Medicine',
  );
  expect(texts()).toContain(
    'General wellness information, not personal medical advice.',
  );
  await act(async () =>
    button('Read Fixture movement topic on MedlinePlus').props.onPress(),
  );
  expect(open).toHaveBeenCalledWith(fixture.items[0].sourceUrl);
  act(() => button('Show next health nugget').props.onPress());
  expect(texts()).toContain('Fixture sleep topic');
  act(() => button('Show next health nugget').props.onPress());
  expect(texts()).toContain('Fixture movement topic');
});
it('labels cached content rather than presenting it as new news', async () => {
  mockFetch.mockResolvedValue({...fixture, stale: true});
  await mount();
  expect(texts()).toContain('Saved tip · checking for updates');
});
it('shows an honest empty state with a working retry', async () => {
  mockFetch.mockResolvedValueOnce({items: [], fetchedAt: null, stale: true});
  await mount();
  expect(texts()).toContain('Your next health nugget is on its way.');
  await act(async () => button('Retry loading health nuggets').props.onPress());
  expect(texts()).toContain(fixture.items[0].body);
});
it('recovers after a network failure without invented content', async () => {
  mockFetch.mockRejectedValueOnce(new Error('offline'));
  await mount();
  expect(texts()).toContain('Health nuggets are temporarily unavailable.');
  await act(async () => button('Retry loading health nuggets').props.onPress());
  expect(texts()).toContain(fixture.items[0].body);
});
it('handles failure to open the source without crashing', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('unavailable'));
  await mount();
  await act(async () =>
    button('Read Fixture movement topic on MedlinePlus').props.onPress(),
  );
  expect(texts()).toContain('Could not open the source. Please try again.');
});
