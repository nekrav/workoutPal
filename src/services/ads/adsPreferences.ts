import {getSetting, setSetting} from '../../database/workoutDatabase';

/**
 * Whether the user has removed ads (the "ad-free" upgrade). Persisted in the
 * same app_settings store as the rest of WorkoutPal's local preferences.
 *
 * NOTE: flipping this flag is the *entitlement* half of the ad-free upgrade. In
 * production it must only be set after a successful in-app purchase (StoreKit /
 * Play Billing, e.g. via `react-native-iap`) and re-derived from the store's
 * receipt on restore/reinstall — never persisted as the source of truth on its
 * own. See AccountScreen for where the purchase flow hooks in.
 */
const ADS_REMOVED_KEY = 'adsRemoved';

export async function getAdsRemoved(): Promise<boolean> {
  return (await getSetting(ADS_REMOVED_KEY)) === '1';
}

export async function setAdsRemoved(removed: boolean): Promise<void> {
  await setSetting(ADS_REMOVED_KEY, removed ? '1' : '0');
}
