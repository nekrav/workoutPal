jest.mock('../src/services/api/authApi', () => ({
  ...jest.requireActual('../src/services/api/authApi'),
  USE_MOCK_BACKEND: false,
  loadSessionToken: async () => 'test-token',
}));
import {AUTH_BASE_URL} from '../src/services/api/authApi';
import {fetchLeaderboard} from '../src/services/api/leaderboardApi';
import {
  fetchPremiumEntitlement,
  verifyPremiumPurchase,
} from '../src/services/premium/premiumApi';
import type {Purchase} from 'react-native-iap';
const originalFetch = globalThis.fetch;
beforeEach(() => {
  globalThis.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({active: false, entries: []}),
  })) as jest.Mock;
});
afterAll(() => {
  globalThis.fetch = originalFetch;
});
it('routes account traffic to the SiteClinch subpath', () => {
  expect(AUTH_BASE_URL).toBe('https://siteclinch.com/demos/repbreak');
});
it('uses the same configured base for store verification and entitlement', async () => {
  await fetchPremiumEntitlement();
  await verifyPremiumPurchase({
    productId: 'test',
    transactionReceipt: 'test',
  } as Purchase);
  expect(jest.mocked(fetch).mock.calls.map(c => c[0])).toEqual([
    `${AUTH_BASE_URL}/v1/purchases/entitlement`,
    `${AUTH_BASE_URL}/v1/purchases/verify`,
  ]);
});
it('reads leaderboard scores from server sessions, never posts client scores to a nonexistent endpoint', async () => {
  await fetchLeaderboard({
    scope: 'week',
    isSignedIn: true,
    userName: 'Test',
    userScore: 999,
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(jest.mocked(fetch).mock.calls[0][0]).toBe(
    `${AUTH_BASE_URL}/v1/leaderboard?scope=week`,
  );
});
