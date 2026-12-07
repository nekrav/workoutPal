import {AppState} from 'react-native';
import mobileAds, {
  AdEventType,
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  AdsConsentStatus,
  InterstitialAd,
  MaxAdContentRating,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';

import {
  ADVERTISING_CONFIGURED,
  AD_GRACE_SESSIONS,
  INTERSTITIAL_AD_UNIT_ID,
  INTERSTITIAL_MIN_INTERVAL_MS,
  REWARDED_AD_UNIT_ID,
  REWARDED_AD_ENABLED,
} from './adConfig';
import {requestTrackingPermissionIfNeeded} from './trackingTransparency';

/**
 * The one place that talks to the Google Mobile Ads SDK.
 *
 * Everything here is best-effort: ads are never load-bearing for the workout
 * experience, so every native call is wrapped so a failure (SDK not linked, no
 * network, no fill, user offline) degrades to "no ad shown" rather than an error
 * the user sees. Interstitials are preloaded and kept warm so they appear at a
 * natural break. Rewarded support is dormant and performs no requests at launch.
 */

let initialized = false;
let initialization: Promise<void> | null = null;

// Fail closed until the current launch has fresh consent information.
let canRequestAds = false;
let requestNonPersonalizedAdsOnly = true;
let consentAllowsPersonalization = false;
let privacyOptionsRequired = false;

let interstitial: InterstitialAd | null = null;
let interstitialLoaded = false;
let interstitialCloseResolvers: Array<() => void> = [];
const RETRY_DELAYS = [30000, 60000, 120000];
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let loadTimer: ReturnType<typeof setTimeout> | null = null;
let loadAttempts = 0;
let retryAt = 0;
let loading = false;
let showing = false;
let adsEnabled = false;
let generation = 0;
let interstitialSubscriptions: Array<() => void> = [];
let adState = 'disabled';
let lastAdError = '';
let lastEventAt = 0;
let lastSkip = '';

/** Read-only, local diagnostics: no tokens, account IDs or consent strings. */
export function getAdDiagnostics() {
  return {
    state: adState,
    attempts: loadAttempts,
    maxAttempts: 4,
    lastError: lastAdError,
    lastEventAt,
    nextRetryAt: retryAt,
    canRequestAds,
    adsEnabled,
    loaded: interstitialLoaded,
    nonPersonalized: requestNonPersonalizedAdsOnly,
    unitId: INTERSTITIAL_AD_UNIT_ID,
    mode: __DEV__ ? 'test' : 'live',
    lastSkip,
  };
}

function disposeInterstitial() {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (loadTimer) {
    clearTimeout(loadTimer);
    loadTimer = null;
  }
  interstitialSubscriptions.forEach(unsubscribe => unsubscribe());
  interstitialSubscriptions = [];
  interstitial = null;
  interstitialLoaded = false;
  loading = false;
  showing = false;
  resolveInterstitialWaiters();
}

/** Cancel retries and in-flight callbacks on sign-out, premium or unmount. */
export function stopAds() {
  adsEnabled = false;
  canRequestAds = false;
  initialized = false;
  generation += 1;
  disposeInterstitial();
  adState = 'disabled';
  retryAt = 0;
}

function recordAdError(error: unknown) {
  const value = error as {code?: string; message?: string} | undefined;
  lastAdError = `${value?.code ?? 'unknown'}: ${
    value?.message ?? 'Ad request failed'
  }`.slice(0, 500);
  lastEventAt = Date.now();
}

function scheduleRetry(error: unknown) {
  recordAdError(error);
  disposeInterstitial();
  if (!adsEnabled || !canRequestAds) {
    adState = 'disabled';
    return;
  }
  const delay = RETRY_DELAYS[loadAttempts - 1];
  if (delay === undefined) {
    adState = 'exhausted';
    retryAt = 0;
    return;
  }
  adState = 'retry-wait';
  retryAt = Date.now() + delay;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    // Never request in background. Foreground refresh resumes this due retry.
    requestInterstitial();
  }, delay);
}

function requestInterstitial() {
  if (
    !adsEnabled ||
    !canRequestAds ||
    AppState.currentState !== 'active' ||
    loading ||
    showing ||
    interstitialLoaded ||
    loadAttempts >= 4 ||
    Date.now() < retryAt
  ) {
    return;
  }
  disposeInterstitial();
  retryAt = 0;
  loadAttempts += 1;
  loading = true;
  adState = 'loading';
  lastEventAt = Date.now();
  try {
    const ad = InterstitialAd.createForAdRequest(INTERSTITIAL_AD_UNIT_ID, {
      requestNonPersonalizedAdsOnly,
    });
    interstitial = ad;
    interstitialSubscriptions = [
      ad.addAdEventListener(AdEventType.LOADED, () => {
        if (interstitial !== ad) {
          return;
        }
        if (loadTimer) {
          clearTimeout(loadTimer);
          loadTimer = null;
        }
        loading = false;
        interstitialLoaded = true;
        adState = 'ready';
        lastEventAt = Date.now();
      }),
      ad.addAdEventListener(AdEventType.ERROR, error => {
        if (interstitial === ad) {
          scheduleRetry(error);
        }
      }),
      ad.addAdEventListener(AdEventType.CLOSED, () => {
        if (interstitial !== ad) {
          return;
        }
        disposeInterstitial();
        loadAttempts = 0;
        requestInterstitial();
      }),
    ];
    loadTimer = setTimeout(() => {
      if (interstitial === ad && loading) {
        scheduleRetry({
          code: 'load-timeout',
          message: 'No SDK load result within 60 seconds',
        });
      }
    }, 60000);
    ad.load();
  } catch (error) {
    scheduleRetry(error);
  }
}

let rewarded: RewardedAd | null = null;
let rewardedLoaded = false;
let rewardedEarnedThisShow = false;
let rewardedResolvers: Array<(earned: boolean) => void> = [];

// Timestamp of the last full-screen ad (interstitial OR rewarded). A rewarded ad
// counts too, so the user never gets a rewarded ad immediately followed by an
// interstitial on the same screen.
let lastFullScreenAdAt = 0;

/**
 * Run the Google UMP consent flow (GDPR/UK). Returns whether we're allowed to
 * request ads. Any missing, unknown, or failed result leaves advertising off.
 */
async function gatherConsent(): Promise<{
  canRequestAds: boolean;
  personalized: boolean;
}> {
  let info = await AdsConsent.requestInfoUpdate({
    tagForUnderAgeOfConsent: false,
  });

  if (
    info.isConsentFormAvailable &&
    info.status === AdsConsentStatus.REQUIRED
  ) {
    info = await AdsConsent.loadAndShowConsentFormIfRequired();
  }

  privacyOptionsRequired =
    info.privacyOptionsRequirementStatus ===
    AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;

  if (!info.canRequestAds || info.status === AdsConsentStatus.UNKNOWN) {
    return {canRequestAds: false, personalized: false};
  }

  // Outside a consent-required region, personalization is permitted by UMP.
  // Where consent applies, require both relevant TCF purposes explicitly.
  if (info.status === AdsConsentStatus.NOT_REQUIRED) {
    return {canRequestAds: true, personalized: true};
  }
  // IDFA-only UMP flows can be OBTAINED without a GDPR TCF string. Do not
  // ask the SDK to decode absent data; keep requests non-personalized.
  const tcString = await AdsConsent.getTCString();
  if (typeof tcString !== 'string' || tcString.trim().length === 0) {
    return {canRequestAds: true, personalized: false};
  }
  const choices = await AdsConsent.getUserChoices();
  return {
    canRequestAds: true,
    personalized:
      choices.storeAndAccessInformationOnDevice &&
      choices.createAPersonalisedAdsProfile &&
      choices.selectPersonalisedAds,
  };
}

/**
 * Initialize consent + the ads SDK, then warm up the first interstitial. Safe
 * to call more than once; only the first call does work. Skip
 * entirely for ad-free users so the SDK never even initializes.
 *
 * The caller waits until onboarding is complete and the app is foregrounded.
 * UMP completes first; ATT is then requested once if iOS still allows it.
 */
export async function initializeAdsAndConsent(options: {
  adsRemoved: boolean;
}): Promise<void> {
  if (options.adsRemoved || !ADVERTISING_CONFIGURED) {
    stopAds();
    return;
  }
  adsEnabled = true;
  if (initialized) {
    return;
  }
  if (initialization) {
    await initialization;
    if (adsEnabled && !initialized) {
      return initializeAdsAndConsent(options);
    }
    return;
  }
  const currentGeneration = generation;
  adState = 'consent';

  initialization = (async () => {
    try {
      canRequestAds = false;
      const consent = await gatherConsent();
      if (currentGeneration !== generation || !adsEnabled) {
        return;
      }
      if (!consent.canRequestAds) {
        adState = 'consent-blocked';
        return;
      }
      consentAllowsPersonalization = consent.personalized;

      const trackingStatus = await requestTrackingPermissionIfNeeded();
      if (currentGeneration !== generation || !adsEnabled) {
        return;
      }
      // Android is not subject to ATT. iOS personalized requests require an
      // affirmative ATT decision; denial/restriction/unavailability stays NPA.
      const trackingAllowsPersonalization =
        trackingStatus === 'authorized' || trackingStatus === 'notApplicable';
      requestNonPersonalizedAdsOnly =
        !consentAllowsPersonalization || !trackingAllowsPersonalization;

      await mobileAds().setRequestConfiguration({
        // A movement-break app is general-audience; keep ad content family-safe.
        maxAdContentRating: MaxAdContentRating.G,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
      });

      await mobileAds().initialize();
      if (currentGeneration !== generation || !adsEnabled) {
        return;
      }
      initialized = true;
      canRequestAds = true;

      preloadInterstitial();
      if (REWARDED_AD_ENABLED) {
        preloadRewarded();
      }
    } catch (error) {
      if (currentGeneration !== generation) {
        return;
      }
      recordAdError(error);
      adState = 'initialization-error';
      if (__DEV__) {
        console.warn('[RepBreak Ads] Initialization failed', error);
      }
      // Consent, ATT, or SDK uncertainty fails closed for this attempt. A later
      // foreground transition may retry (for example if iOS was not active).
      canRequestAds = false;
    } finally {
      initialization = null;
    }
  })();
  return initialization;
}

/** Re-check ATT after returning from Settings and rebuild future requests. */
export async function refreshAdsOnForeground(options: {
  adsRemoved: boolean;
}): Promise<void> {
  if (options.adsRemoved || !ADVERTISING_CONFIGURED) {
    stopAds();
    return;
  }
  if (!initialized || !canRequestAds) {
    return initializeAdsAndConsent(options);
  }
  const currentGeneration = generation;
  try {
    const trackingStatus = await requestTrackingPermissionIfNeeded();
    if (currentGeneration !== generation || !adsEnabled) {
      return;
    }
    const nextNonPersonalized =
      !consentAllowsPersonalization ||
      (trackingStatus !== 'authorized' && trackingStatus !== 'notApplicable');
    if (nextNonPersonalized !== requestNonPersonalizedAdsOnly) {
      requestNonPersonalizedAdsOnly = nextNonPersonalized;
      interstitial = null;
      rewarded = null;
      preloadInterstitial();
      if (REWARDED_AD_ENABLED) {
        preloadRewarded();
      }
    }
    requestInterstitial();
  } catch (error) {
    recordAdError(error);
    stopAds();
    adState = 'initialization-error';
  }
}

export function isPrivacyOptionsRequired(): boolean {
  return ADVERTISING_CONFIGURED && privacyOptionsRequired;
}

export async function showAdPrivacyOptions(): Promise<boolean> {
  if (!isPrivacyOptionsRequired()) {
    return false;
  }
  stopAds();
  const privacyGeneration = generation;
  try {
    const result = await AdsConsent.showPrivacyOptionsForm();
    if (privacyGeneration !== generation) {
      return false;
    }
    privacyOptionsRequired =
      result.privacyOptionsRequirementStatus ===
      AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
    // Apply changed consent on subsequent requests by rebuilding loaded ads.
    stopAds();
    rewarded = null;
    await initializeAdsAndConsent({adsRemoved: false});
    return true;
  } catch {
    canRequestAds = false;
    return false;
  }
}

function preloadInterstitial(): void {
  disposeInterstitial();
  loadAttempts = 0;
  retryAt = 0;
  requestInterstitial();
}

function resolveInterstitialWaiters(): void {
  const resolvers = interstitialCloseResolvers;
  interstitialCloseResolvers = [];
  resolvers.forEach(resolve => resolve());
}

/**
 * Show an interstitial if — and only if — it's appropriate right now:
 *   • the user hasn't paid to remove ads,
 *   • consent allows ads,
 *   • they're past the new-user grace window,
 *   • enough time has passed since the last full-screen ad, and
 *   • an ad is actually loaded (we never block the UI waiting for one).
 *
 * Resolves when the ad is dismissed (so the caller can navigate afterwards), or
 * immediately when no ad is shown. Never rejects.
 */
export async function maybeShowInterstitial(options: {
  adsRemoved: boolean;
  completedSessions: number;
}): Promise<void> {
  if (options.adsRemoved || !canRequestAds || !adsEnabled) {
    lastSkip = 'premium, signed-out or consent blocked';
    return;
  }
  if (AppState.currentState !== 'active') {
    lastSkip = 'background';
    return;
  }
  if (options.completedSessions < AD_GRACE_SESSIONS) {
    lastSkip = 'fewer than 3 completed breaks';
    return;
  }
  if (Date.now() - lastFullScreenAdAt < INTERSTITIAL_MIN_INTERVAL_MS) {
    lastSkip = 'four-minute cooldown';
    return;
  }
  if (!interstitial || !interstitialLoaded) {
    lastSkip = 'ad not loaded';
    requestInterstitial();
    return;
  }

  await new Promise<void>(resolve => {
    interstitialCloseResolvers.push(resolve);
    const ad = interstitial!;
    const failed = (error: unknown) => {
      if (interstitial === ad) {
        scheduleRetry(error);
      }
    };
    try {
      lastFullScreenAdAt = Date.now();
      interstitialLoaded = false;
      showing = true;
      adState = 'showing';
      lastSkip = '';
      Promise.resolve(ad.show()).catch(failed);
    } catch (error) {
      failed(error);
    }
  });
}

function preloadRewarded(): void {
  try {
    rewarded = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID, {
      requestNonPersonalizedAdsOnly,
    });
    rewardedLoaded = false;

    rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      rewardedLoaded = true;
    });
    rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      rewardedEarnedThisShow = true;
    });
    rewarded.addAdEventListener(AdEventType.ERROR, () => {
      rewardedLoaded = false;
    });
    rewarded.addAdEventListener(AdEventType.CLOSED, () => {
      rewardedLoaded = false;
      const earned = rewardedEarnedThisShow;
      rewardedEarnedThisShow = false;
      const resolvers = rewardedResolvers;
      rewardedResolvers = [];
      resolvers.forEach(resolve => resolve(earned));
      try {
        rewarded?.load();
      } catch {
        // ignore — a later show will find it unloaded and no-op.
      }
    });

    rewarded.load();
  } catch {
    rewarded = null;
    rewardedLoaded = false;
  }
}

/** Whether a rewarded ad is loaded and allowed — used to gate opt-in offers. */
export function isRewardedReady(options: {adsRemoved: boolean}): boolean {
  return (
    REWARDED_AD_ENABLED &&
    !options.adsRemoved &&
    canRequestAds &&
    rewardedLoaded &&
    !!rewarded
  );
}

/**
 * Show a rewarded ad the user opted into. Resolves `true` only if they watched
 * far enough to earn the reward, `false` otherwise (dismissed early, not loaded,
 * consent/ad-free). Never rejects — the caller just doesn't grant the bonus.
 */
export async function showRewardedAd(options: {
  adsRemoved: boolean;
}): Promise<boolean> {
  if (!isRewardedReady(options)) {
    return false;
  }

  return new Promise<boolean>(resolve => {
    rewardedResolvers.push(resolve);
    try {
      lastFullScreenAdAt = Date.now();
      rewarded!.show();
    } catch {
      rewardedResolvers = rewardedResolvers.filter(r => r !== resolve);
      resolve(false);
    }
  });
}
