const fs = require('fs');
const path = require('path');

it('declares main-thread initialization for the native ads module', () => {
  const source = fs.readFileSync(
    path.join(
      __dirname,
      '../node_modules/react-native-google-mobile-ads/ios/RNGoogleMobileAds/RNGoogleMobileAdsNativeModule.mm',
    ),
    'utf8',
  );
  expect(source).toMatch(
    /\+\s*\(BOOL\)requiresMainQueueSetup\s*\{\s*return YES;/,
  );
});
