import {
  fetchHealthNuggets,
  parseHealthNuggets,
  isHealthSourceUrl,
} from '../src/services/api/healthNuggetsApi';

jest.mock('../src/services/api/authApi', () => ({
  AUTH_BASE_URL: 'https://siteclinch.com/demos/repbreak',
}));
const item = {
  id: 'fixture',
  title: 'Fixture topic',
  body: 'Test-only source passage.',
  category: 'movement',
  sourceName: 'MedlinePlus, National Library of Medicine',
  sourceUrl: 'https://medlineplus.gov/benefitsofexercise.html',
  sourceUpdatedAt: null,
};
const response = {
  items: [item],
  fetchedAt: '2026-10-20T12:00:00Z',
  stale: false,
};
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

it('uses our public API without sending account credentials to a third party', async () => {
  const request = jest.fn(async () => ({ok: true, json: async () => response}));
  globalThis.fetch = request as unknown as typeof fetch;
  await expect(fetchHealthNuggets()).resolves.toEqual(response);
  expect(request).toHaveBeenCalledWith(
    'https://siteclinch.com/demos/repbreak/v1/health-nuggets',
    expect.objectContaining({
      method: 'GET',
      headers: {Accept: 'application/json'},
    }),
  );
});
it('does not invent a health nugget when the API fails', async () => {
  globalThis.fetch = jest.fn(async () => ({ok: false})) as unknown as typeof fetch;
  await expect(fetchHealthNuggets()).rejects.toThrow('temporarily unavailable');
});
it('accepts an empty or stale server cache', () => {
  expect(parseHealthNuggets({items: [], fetchedAt: null, stale: true})).toEqual(
    {items: [], fetchedAt: null, stale: true},
  );
});
it.each([
  'javascript:alert(1)',
  'https://medlineplus.gov.attacker.com/x.html',
  'http://medlineplus.gov/stress.html',
  'https://medlineplus.gov@attacker.com/x.html',
])('blocks unsafe source links: %s', url => {
  expect(isHealthSourceUrl(url)).toBe(false);
  expect(
    parseHealthNuggets({...response, items: [{...item, sourceUrl: url}]}).items,
  ).toEqual([]);
});
it('rejects malformed envelopes, missing provenance and overlong content', () => {
  expect(() => parseHealthNuggets({items: 'wrong'})).toThrow();
  expect(
    parseHealthNuggets({
      ...response,
      items: [
        {...item, sourceName: 'Unknown'},
        {...item, body: 'x'.repeat(2001)},
      ],
    }).items,
  ).toEqual([]);
});
it('limits cards without silently truncating medical text', () => {
  const data = parseHealthNuggets({
    ...response,
    items: Array.from({length: 5}, (_, i) => ({...item, id: String(i)})),
  });
  expect(data.items).toHaveLength(3);
  expect(data.items[0].body).toBe(item.body);
});
