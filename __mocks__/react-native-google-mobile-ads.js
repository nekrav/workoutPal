/**
 * Jest mock for react-native-google-mobile-ads.
 *
 * Placed in the project-root `__mocks__` folder adjacent to node_modules, so
 * Jest substitutes it automatically for every test that (transitively) imports
 * the native module — no per-file `jest.mock()` needed. It gives the ads service
 * a well-behaved, no-op SDK: consent resolves as "not required", ads never load
 * (so nothing is ever shown in tests), and no native bridge is touched.
 */

const noopUnsubscribe = () => () => {};

class FakeAd {
  addAdEventListener = jest.fn(noopUnsubscribe);
  load = jest.fn();
  show = jest.fn();
  get loaded() {
    return false;
  }
}

const InterstitialAd = {
  createForAdRequest: jest.fn(() => new FakeAd()),
};

const RewardedAd = {
  createForAdRequest: jest.fn(() => new FakeAd()),
};

const AdsConsent = {
  requestInfoUpdate: jest.fn(async () => ({
    status: 'NOT_REQUIRED',
    canRequestAds: true,
    isConsentFormAvailable: false,
    privacyOptionsRequirementStatus: 'NOT_REQUIRED',
  })),
  loadAndShowConsentFormIfRequired: jest.fn(async () => ({
    status: 'NOT_REQUIRED',
    canRequestAds: true,
    isConsentFormAvailable: false,
    privacyOptionsRequirementStatus: 'NOT_REQUIRED',
  })),
  showForm: jest.fn(async () => ({})),
  reset: jest.fn(),
};

const mobileAds = () => ({
  initialize: jest.fn(async () => []),
  setRequestConfiguration: jest.fn(async () => undefined),
});

const AdEventType = {
  LOADED: 'loaded',
  ERROR: 'error',
  OPENED: 'opened',
  CLICKED: 'clicked',
  CLOSED: 'closed',
  PAID: 'paid',
};

const RewardedAdEventType = {
  LOADED: 'rewarded_loaded',
  EARNED_REWARD: 'rewarded_earned_reward',
};

const AdsConsentStatus = {
  UNKNOWN: 'UNKNOWN',
  REQUIRED: 'REQUIRED',
  NOT_REQUIRED: 'NOT_REQUIRED',
  OBTAINED: 'OBTAINED',
};

const MaxAdContentRating = {
  G: 'G',
  PG: 'PG',
  T: 'T',
  MA: 'MA',
};

const TestIds = {
  INTERSTITIAL: 'ca-app-pub-3940256099942544/1033173712',
  REWARDED: 'ca-app-pub-3940256099942544/5224354917',
  BANNER: 'ca-app-pub-3940256099942544/6300978111',
  APP_OPEN: 'ca-app-pub-3940256099942544/5575463023',
};

module.exports = {
  __esModule: true,
  default: mobileAds,
  MobileAds: mobileAds,
  InterstitialAd,
  RewardedAd,
  AdsConsent,
  AdsConsentStatus,
  AdEventType,
  RewardedAdEventType,
  MaxAdContentRating,
  TestIds,
};
