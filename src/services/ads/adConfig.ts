import {Platform} from 'react-native';
import {TestIds} from 'react-native-google-mobile-ads';

/**
 * AdMob unit IDs and pacing rules for RepBreak.
 *
 * In development builds (`__DEV__`) we ALWAYS use Google's official test units.
 * Requesting live ads on a debug build — or ever tapping your own live ads — is
 * an AdMob policy violation that can permanently ban the account. The real units
 * are only used in release builds, and must be filled in below before shipping.
 *
 * The AdMob *app* IDs live in `app.json` and are injected into the built iOS
 * Info.plist by the native RNGoogleMobileAds build phase. These constants are
 * the per-placement *unit* IDs used when requesting individual ads.
 */

export const IOS_INTERSTITIAL_AD_UNIT_ID =
  'ca-app-pub-1697463595586864/1054701915';

const PROD_INTERSTITIAL_AD_UNIT_ID =
  Platform.select({
    ios: IOS_INTERSTITIAL_AD_UNIT_ID,
    android: 'ca-app-pub-0000000000000000/0000000000',
  }) ?? '';

const LIVE_AD_UNIT_PATTERN = /^ca-app-pub-\d{16}\/\d{10}$/;
export const isValidLiveAdUnitId = (value: string) =>
  LIVE_AD_UNIT_PATTERN.test(value) && !value.includes('0000000000000000');

export const isInterstitialReleaseConfigured = (unitId: string) =>
  isValidLiveAdUnitId(unitId);

/** Rewarded ads are deliberately out of scope for launch. */
export const REWARDED_AD_ENABLED = false;

/** Each platform is release-ready when its launch placement is valid. */
export const ADVERTISING_CONFIGURED = __DEV__
  ? true
  : isInterstitialReleaseConfigured(PROD_INTERSTITIAL_AD_UNIT_ID);

export const INTERSTITIAL_AD_UNIT_ID = __DEV__
  ? TestIds.INTERSTITIAL
  : PROD_INTERSTITIAL_AD_UNIT_ID;

export const REWARDED_AD_UNIT_ID = __DEV__ ? TestIds.REWARDED : '';

/**
 * Pacing — tuned to keep movement breaks feeling like a reward, not an ad break.
 *
 * These are short, frequent sessions (a reminder every N minutes), so the risk
 * is over-showing. Two guards prevent that:
 *
 *  - A GRACE window: no interstitials at all until the user has finished a few
 *    sessions, so brand-new users never hit an ad in their first minutes (the
 *    single biggest retention killer).
 *  - A minimum INTERVAL between interstitials, so someone knocking out several
 *    quick breaks in a row sees at most one ad per window — Duolingo-style.
 *
 * Rewarded ads remain disabled for launch and are not part of this pacing model.
 */
export const AD_GRACE_SESSIONS = 3;
export const INTERSTITIAL_MIN_INTERVAL_MS = 4 * 60 * 1000;
