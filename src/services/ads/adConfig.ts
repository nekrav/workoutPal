import {Platform} from 'react-native';
import {TestIds} from 'react-native-google-mobile-ads';

/**
 * AdMob unit IDs and pacing rules for WorkoutPal.
 *
 * In development builds (`__DEV__`) we ALWAYS use Google's official test units.
 * Requesting live ads on a debug build — or ever tapping your own live ads — is
 * an AdMob policy violation that can permanently ban the account. The real units
 * are only used in release builds, and must be filled in below before shipping.
 *
 * The AdMob *app* IDs live in `firebase.json` (Android) and `ios/.../Info.plist`
 * (`GADApplicationIdentifier`, iOS). These constants are the per-placement *unit*
 * IDs used when requesting individual ads.
 */

// TODO(ads): before release, replace these with your real AdMob ad-unit IDs from
// https://apps.admob.com (Apps → your app → Ad units). Until then, release builds
// would request against empty IDs, so keep the app on debug/test until they're set.
const PROD_INTERSTITIAL_AD_UNIT_ID =
  Platform.select({
    ios: 'ca-app-pub-0000000000000000/0000000000',
    android: 'ca-app-pub-0000000000000000/0000000000',
  }) ?? '';

const PROD_REWARDED_AD_UNIT_ID =
  Platform.select({
    ios: 'ca-app-pub-0000000000000000/0000000000',
    android: 'ca-app-pub-0000000000000000/0000000000',
  }) ?? '';

export const INTERSTITIAL_AD_UNIT_ID = __DEV__
  ? TestIds.INTERSTITIAL
  : PROD_INTERSTITIAL_AD_UNIT_ID;

export const REWARDED_AD_UNIT_ID = __DEV__
  ? TestIds.REWARDED
  : PROD_REWARDED_AD_UNIT_ID;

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
 * Rewarded ads are exempt from both: they are opt-in, so the user always chooses
 * them, and they only ever help (bonus XP).
 */
export const AD_GRACE_SESSIONS = 3;
export const INTERSTITIAL_MIN_INTERVAL_MS = 4 * 60 * 1000;
