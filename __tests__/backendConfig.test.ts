jest.mock('../src/database/workoutDatabase', () => ({}));

import {AUTH_BASE_URL, USE_MOCK_BACKEND} from '../src/services/api/authApi';
import {INTERSTITIAL_AD_UNIT_ID} from '../src/services/ads/adConfig';
import {TestIds} from 'react-native-google-mobile-ads';

jest.mock('react-native-google-mobile-ads', () => ({
  TestIds: {
    INTERSTITIAL: 'google-test-interstitial',
    REWARDED: 'google-test-rewarded',
  },
}));

it('uses the deployed API while keeping debug ads in test mode', () => {
  expect(USE_MOCK_BACKEND).toBe(false);
  expect(AUTH_BASE_URL).toBe('https://siteclinch.com/demos/repbreak');
  expect(INTERSTITIAL_AD_UNIT_ID).toBe(TestIds.INTERSTITIAL);
});
