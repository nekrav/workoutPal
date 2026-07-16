import mobileAds, {
  AdEventType,
  AdsConsent,
  AdsConsentStatus,
  InterstitialAd,
  MaxAdContentRating,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';

import {
  AD_GRACE_SESSIONS,
  INTERSTITIAL_AD_UNIT_ID,
  INTERSTITIAL_MIN_INTERVAL_MS,
  REWARDED_AD_UNIT_ID,
} from './adConfig';

/**
 * The one place that talks to the Google Mobile Ads SDK.
 *
 * Everything here is best-effort: ads are never load-bearing for the workout
 * experience, so every native call is wrapped so a failure (SDK not linked, no
 * network, no fill, user offline) degrades to "no ad shown" rather than an error
 * the user sees. Interstitial/rewarded ads are preloaded and kept warm so they
 * appear instantly at a natural break instead of behind a spinner.
 */

let initialized = false;

// Whether consent allows us to request ads at all. False only when the user is in
// a consent-required region (EEA/UK) and declined — in which case we show nothing.
let canRequestAds = true;

let interstitial: InterstitialAd | null = null;
let interstitialLoaded = false;
let interstitialCloseResolvers: Array<() => void> = [];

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
 * request ads. Failing open (returning true) is deliberate: a consent-service
 * hiccup shouldn't silently kill monetization outside regulated regions, and the
 * SDK still respects any stored consent when it actually serves the ad.
 */
async function gatherConsent(): Promise<boolean> {
  try {
    const info = await AdsConsent.requestInfoUpdate();

    if (
      info.isConsentFormAvailable &&
      info.status === AdsConsentStatus.REQUIRED
    ) {
      const result = await AdsConsent.loadAndShowConsentFormIfRequired();
      return result.canRequestAds;
    }

    return info.canRequestAds;
  } catch {
    return true;
  }
}

/**
 * Initialize consent + the ads SDK, then warm up the first interstitial and
 * rewarded ad. Safe to call more than once; only the first call does work. Skip
 * entirely for ad-free users so the SDK never even initializes.
 *
 * iOS App Tracking Transparency (ATT): the SDK serves non-personalized ads when
 * tracking isn't authorized, which is fully compliant. To additionally prompt for
 * the IDFA (higher eCPM), request ATT here before `initialize()` using a tracking
 * module (e.g. `react-native-tracking-transparency`); the Info.plist already
 * carries `NSUserTrackingUsageDescription` for it.
 */
export async function initializeAdsAndConsent(): Promise<void> {
  if (initialized) {
    return;
  }
  initialized = true;

  try {
    canRequestAds = await gatherConsent();

    await mobileAds().setRequestConfiguration({
      // A movement-break app is general-audience; keep ad content family-safe.
      maxAdContentRating: MaxAdContentRating.G,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });

    await mobileAds().initialize();

    if (canRequestAds) {
      preloadInterstitial();
      preloadRewarded();
    }
  } catch {
    // Non-fatal: leave ads disabled for this launch.
  }
}

function preloadInterstitial(): void {
  try {
    interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_AD_UNIT_ID);
    interstitialLoaded = false;

    interstitial.addAdEventListener(AdEventType.LOADED, () => {
      interstitialLoaded = true;
    });
    interstitial.addAdEventListener(AdEventType.ERROR, () => {
      interstitialLoaded = false;
    });
    interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      interstitialLoaded = false;
      resolveInterstitialWaiters();
      // Warm up the next one for the following break.
      try {
        interstitial?.load();
      } catch {
        // ignore — a later maybeShow will find it unloaded and skip.
      }
    });

    interstitial.load();
  } catch {
    interstitial = null;
    interstitialLoaded = false;
  }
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
  if (options.adsRemoved || !canRequestAds) {
    return;
  }
  if (options.completedSessions < AD_GRACE_SESSIONS) {
    return;
  }
  if (Date.now() - lastFullScreenAdAt < INTERSTITIAL_MIN_INTERVAL_MS) {
    return;
  }
  if (!interstitial || !interstitialLoaded) {
    return;
  }

  await new Promise<void>(resolve => {
    interstitialCloseResolvers.push(resolve);
    try {
      lastFullScreenAdAt = Date.now();
      interstitial!.show();
    } catch {
      interstitialCloseResolvers = interstitialCloseResolvers.filter(
        r => r !== resolve,
      );
      resolve();
    }
  });
}

function preloadRewarded(): void {
  try {
    rewarded = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID);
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
  return !options.adsRemoved && canRequestAds && rewardedLoaded && !!rewarded;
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
