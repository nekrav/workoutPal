export {};

type HarnessOptions = {
  configured?: boolean;
  consentError?: boolean;
  consentStatus?: 'NOT_REQUIRED' | 'OBTAINED';
  trackingStatus?: 'authorized' | 'denied' | 'restricted';
  personalizedConsent?: boolean;
  tcString?: string | null;
};

function createHarness(options: HarnessOptions = {}) {
  jest.resetModules();
  const requestInfoUpdate = options.consentError
    ? jest.fn().mockRejectedValue(new Error('UMP unavailable'))
    : jest.fn().mockResolvedValue({
        canRequestAds: true,
        isConsentFormAvailable: false,
        privacyOptionsRequirementStatus: 'NOT_REQUIRED',
        status: options.consentStatus ?? 'NOT_REQUIRED',
      });
  const initialize = jest.fn().mockResolvedValue([]);
  const setRequestConfiguration = jest.fn().mockResolvedValue(undefined);
  const interstitialLoad = jest.fn();
  const rewardedLoad = jest.fn();
  const listeners: Record<string, (error?: unknown) => void> = {};
  const appState = {currentState: 'active'};
  jest.doMock('react-native', () => ({AppState: appState}));
  const interstitialShow = jest.fn().mockResolvedValue(undefined);
  const createInterstitial = jest.fn(() => ({
    addAdEventListener: jest.fn((event, listener) => {
      listeners[event] = listener;
      return jest.fn();
    }),
    load: interstitialLoad,
    show: interstitialShow,
  }));
  const createRewarded = jest.fn(() => ({
    addAdEventListener: jest.fn(),
    load: rewardedLoad,
    show: jest.fn(),
  }));
  const mobileAds = jest.fn(() => ({initialize, setRequestConfiguration}));

  jest.doMock('../src/services/ads/adConfig', () => ({
    ADVERTISING_CONFIGURED: options.configured ?? true,
    AD_GRACE_SESSIONS: 3,
    INTERSTITIAL_AD_UNIT_ID: 'test-interstitial',
    INTERSTITIAL_MIN_INTERVAL_MS: 100,
    REWARDED_AD_ENABLED: false,
    REWARDED_AD_UNIT_ID: 'test-rewarded',
  }));
  jest.doMock('../src/services/ads/trackingTransparency', () => ({
    requestTrackingPermissionIfNeeded: jest
      .fn()
      .mockResolvedValue(options.trackingStatus ?? 'authorized'),
  }));
  jest.doMock('react-native-google-mobile-ads', () => ({
    __esModule: true,
    default: mobileAds,
    AdEventType: {LOADED: 'loaded', ERROR: 'error', CLOSED: 'closed'},
    AdsConsent: {
      requestInfoUpdate,
      getTCString: jest
        .fn()
        .mockResolvedValue(
          'tcString' in options ? options.tcString : 'test-consent-string',
        ),
      loadAndShowConsentFormIfRequired: jest.fn(),
      getUserChoices: jest.fn().mockResolvedValue({
        storeAndAccessInformationOnDevice: options.personalizedConsent ?? true,
        createAPersonalisedAdsProfile: options.personalizedConsent ?? true,
        selectPersonalisedAds: options.personalizedConsent ?? true,
      }),
      showPrivacyOptionsForm: jest.fn(),
    },
    AdsConsentPrivacyOptionsRequirementStatus: {
      REQUIRED: 'REQUIRED',
      NOT_REQUIRED: 'NOT_REQUIRED',
    },
    AdsConsentStatus: {
      UNKNOWN: 'UNKNOWN',
      REQUIRED: 'REQUIRED',
      NOT_REQUIRED: 'NOT_REQUIRED',
      OBTAINED: 'OBTAINED',
    },
    InterstitialAd: {createForAdRequest: createInterstitial},
    MaxAdContentRating: {G: 'G'},
    RewardedAd: {createForAdRequest: createRewarded},
    RewardedAdEventType: {LOADED: 'loaded', EARNED_REWARD: 'reward'},
  }));

  const service = require('../src/services/ads/adsService');
  const tracking = require('../src/services/ads/trackingTransparency');
  return {
    ...service,
    appState,
    getUserChoices: require('react-native-google-mobile-ads').AdsConsent
      .getUserChoices,
    listeners,
    interstitialShow,
    interstitialLoad,
    createInterstitial,
    createRewarded,
    initialize,
    requestInfoUpdate,
    requestTracking: tracking.requestTrackingPermissionIfNeeded,
  };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

describe('advertising privacy launch gate', () => {
  it('retries failed loads with bounded backoff and exposes the SDK error', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    for (const delay of [30000, 60000, 120000]) {
      h.listeners.error({
        code: 'googleMobileAds/no-fill',
        message: 'No ad to show',
      });
      jest.advanceTimersByTime(delay - 1);
      const count = h.interstitialLoad.mock.calls.length;
      jest.advanceTimersByTime(1);
      expect(h.interstitialLoad).toHaveBeenCalledTimes(count + 1);
    }
    h.listeners.error({
      code: 'googleMobileAds/no-fill',
      message: 'No ad to show',
    });
    jest.advanceTimersByTime(600000);
    expect(h.interstitialLoad).toHaveBeenCalledTimes(4);
    expect(h.getAdDiagnostics()).toMatchObject({
      state: 'exhausted',
      attempts: 4,
      lastError: 'googleMobileAds/no-fill: No ad to show',
    });
  });
  it('pauses retries in background and resumes once when foregrounded', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    h.listeners.error({code: 'network', message: 'offline'});
    h.appState.currentState = 'background';
    jest.advanceTimersByTime(30000);
    expect(h.interstitialLoad).toHaveBeenCalledTimes(1);
    h.appState.currentState = 'active';
    await h.refreshAdsOnForeground({adsRemoved: false});
    await h.refreshAdsOnForeground({adsRemoved: false});
    expect(h.interstitialLoad).toHaveBeenCalledTimes(2);
  });
  it('cancels retries and ignores stale SDK events after stop', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    const staleLoaded = h.listeners.loaded;
    h.listeners.error({code: 'no-fill'});
    h.stopAds();
    staleLoaded();
    jest.advanceTimersByTime(600000);
    expect(h.interstitialLoad).toHaveBeenCalledTimes(1);
    expect(h.getAdDiagnostics()).toMatchObject({
      state: 'disabled',
      loaded: false,
    });
  });
  it('times out a stalled request then retries without blocking navigation', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    jest.advanceTimersByTime(60000);
    expect(h.getAdDiagnostics().lastError).toContain('load-timeout');
    await h.maybeShowInterstitial({adsRemoved: false, completedSessions: 3});
    expect(h.interstitialShow).not.toHaveBeenCalled();
    jest.advanceTimersByTime(30000);
    expect(h.interstitialLoad).toHaveBeenCalledTimes(2);
  });
  it('stops pending retries when premium is resolved on foreground', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    h.listeners.error({code: 'no-fill'});
    await h.refreshAdsOnForeground({adsRemoved: true});
    jest.advanceTimersByTime(30000);
    expect(h.interstitialLoad).toHaveBeenCalledTimes(1);
  });
  it.each([undefined, null, '', '   '])(
    'does not decode missing TCF consent (%s)',
    async tcString => {
      const h = createHarness({consentStatus: 'OBTAINED', tcString});
      await h.initializeAdsAndConsent({adsRemoved: false});
      expect(h.getUserChoices).not.toHaveBeenCalled();
      expect(h.createInterstitial).toHaveBeenCalledWith('test-interstitial', {
        requestNonPersonalizedAdsOnly: true,
      });
    },
  );
  it('does not strand navigation when the native show promise rejects', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    h.listeners.loaded();
    h.interstitialShow.mockRejectedValueOnce(new Error('presentation failed'));
    await expect(
      h.maybeShowInterstitial({adsRemoved: false, completedSessions: 3}),
    ).resolves.toBeUndefined();
  });
  it('finishes navigation when the SDK emits a presentation error', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    h.listeners.loaded();
    const shown = h.maybeShowInterstitial({
      adsRemoved: false,
      completedSessions: 3,
    });
    h.listeners.error();
    await expect(shown).resolves.toBeUndefined();
  });

  it('does nothing in an unconfigured release build', async () => {
    const h = createHarness({configured: false});
    await h.initializeAdsAndConsent({adsRemoved: false});
    expect(h.requestInfoUpdate).not.toHaveBeenCalled();
    expect(h.requestTracking).not.toHaveBeenCalled();
    expect(h.initialize).not.toHaveBeenCalled();
    expect(h.createInterstitial).not.toHaveBeenCalled();
  });

  it('does nothing for an ad-free premium user', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: true});
    expect(h.requestInfoUpdate).not.toHaveBeenCalled();
    expect(h.initialize).not.toHaveBeenCalled();
  });

  it('loads personalized ads only after consent and ATT authorization', async () => {
    const h = createHarness({
      consentStatus: 'OBTAINED',
      personalizedConsent: true,
      trackingStatus: 'authorized',
    });
    await h.initializeAdsAndConsent({adsRemoved: false});
    expect(h.initialize).toHaveBeenCalledTimes(1);
    expect(h.createInterstitial).toHaveBeenCalledWith('test-interstitial', {
      requestNonPersonalizedAdsOnly: false,
    });
    expect(h.createRewarded).not.toHaveBeenCalled();
    expect(h.isRewardedReady({adsRemoved: false})).toBe(false);
  });

  it('uses non-personalized requests when ATT is denied', async () => {
    const h = createHarness({trackingStatus: 'denied'});
    await h.initializeAdsAndConsent({adsRemoved: false});
    expect(h.createInterstitial).toHaveBeenCalledWith('test-interstitial', {
      requestNonPersonalizedAdsOnly: true,
    });
  });

  it('rebuilds future requests as non-personalized after ATT revocation', async () => {
    const h = createHarness({trackingStatus: 'authorized'});
    await h.initializeAdsAndConsent({adsRemoved: false});
    h.requestTracking.mockResolvedValue('denied');
    await h.refreshAdsOnForeground({adsRemoved: false});
    expect(h.createInterstitial).toHaveBeenLastCalledWith('test-interstitial', {
      requestNonPersonalizedAdsOnly: true,
    });
  });

  it('fails closed when UMP cannot refresh consent', async () => {
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const h = createHarness({consentError: true});
    await h.initializeAdsAndConsent({adsRemoved: false});
    expect(warning).toHaveBeenCalledWith(
      '[RepBreak Ads] Initialization failed',
      expect.any(Error),
    );
    warning.mockRestore();
    expect(h.requestTracking).not.toHaveBeenCalled();
    expect(h.initialize).not.toHaveBeenCalled();
    expect(h.createInterstitial).not.toHaveBeenCalled();
  });

  it('never loads rewarded ads for the interstitial-only launch', async () => {
    const h = createHarness();
    await h.initializeAdsAndConsent({adsRemoved: false});
    await h.refreshAdsOnForeground({adsRemoved: false});
    expect(h.createRewarded).not.toHaveBeenCalled();
    expect(h.isRewardedReady({adsRemoved: false})).toBe(false);
    await expect(h.showRewardedAd({adsRemoved: false})).resolves.toBe(false);
  });
});
