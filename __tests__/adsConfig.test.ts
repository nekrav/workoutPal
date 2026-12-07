import {TestIds} from 'react-native-google-mobile-ads';

import {
  INTERSTITIAL_AD_UNIT_ID,
  IOS_INTERSTITIAL_AD_UNIT_ID,
  REWARDED_AD_ENABLED,
  REWARDED_AD_UNIT_ID,
  isInterstitialReleaseConfigured,
  isValidLiveAdUnitId,
} from '../src/services/ads/adConfig';

const IOS_APP_ID = 'ca-app-pub-1697463595586864~2048927227';
const IOS_INTERSTITIAL_ID = 'ca-app-pub-1697463595586864/1054701915';
const fs = require('fs');

describe('AdMob launch configuration', () => {
  it('preserves the supplied IDs with their distinct app/unit formats', () => {
    expect(IOS_APP_ID).toMatch(/^ca-app-pub-\d{16}~\d{10}$/);
    expect(IOS_INTERSTITIAL_AD_UNIT_ID).toBe(IOS_INTERSTITIAL_ID);
    expect(isValidLiveAdUnitId(IOS_INTERSTITIAL_AD_UNIT_ID)).toBe(true);
    expect(isValidLiveAdUnitId(IOS_APP_ID)).toBe(false);
  });

  it('keeps app.json and the source Info.plist consistent', () => {
    const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
    const infoPlist = fs.readFileSync('ios/RepBreak/Info.plist', 'utf8');

    expect(appJson['react-native-google-mobile-ads']).toMatchObject({
      android_app_id: 'ca-app-pub-3940256099942544~3347511713',
      ios_app_id: IOS_APP_ID,
      delay_app_measurement_init: true,
    });
    expect(infoPlist).toContain(
      `<key>GADApplicationIdentifier</key>\n\t<string>${IOS_APP_ID}</string>`,
    );
  });

  it('is release-ready with a valid interstitial alone', () => {
    expect(isInterstitialReleaseConfigured(IOS_INTERSTITIAL_ID)).toBe(true);
    expect(isInterstitialReleaseConfigured('')).toBe(false);
    expect(REWARDED_AD_ENABLED).toBe(false);
  });

  it('uses only Google test units in debug and no live rewarded unit', () => {
    expect(INTERSTITIAL_AD_UNIT_ID).toBe(TestIds.INTERSTITIAL);
    expect(REWARDED_AD_UNIT_ID).toBe(TestIds.REWARDED);
    expect(INTERSTITIAL_AD_UNIT_ID).not.toBe(IOS_INTERSTITIAL_ID);
  });
});
