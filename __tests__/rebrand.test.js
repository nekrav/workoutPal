const fs = require('fs');
const path = require('path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
it('registers RepBreak and routes Release traffic to the renamed API', () => {
  expect(JSON.parse(read('app.json'))).toMatchObject({
    name: 'RepBreak',
    displayName: 'RepBreak',
  });
  expect(read('src/services/api/authApi.ts')).toContain(
    'https://siteclinch.com/demos/repbreak',
  );
  expect(read('src/database/workoutDatabase.ts')).toContain("'repbreak.db'");
});
it('uses the new iOS and Android identities with matching native modules', () => {
  expect(read('ios/RepBreak.xcodeproj/project.pbxproj')).toContain(
    'com.sarken.repbreak',
  );
  expect(read('android/app/build.gradle')).toContain(
    'applicationId "com.repbreak"',
  );
  expect(
    read('packages/react-native-repbreak-video-share/ios/RepBreakVideoShare.h'),
  ).toContain('@interface RepBreakVideoShare');
  expect(read('src/services/videoSharing.ts')).toContain(
    'NativeModules.RepBreakVideoShare',
  );
});
it('uses the confirmed Apple product ID while preserving the Android SKU', () => {
  for (const file of [
    'src/services/premium/premiumRules.ts',
    'server/src/purchases/receipt-verifier.ts',
  ]) {
    expect(read(file)).toContain('repbreakliftime');
    expect(read(file)).toContain('com.milleniumgroup.repbreak.premium.lifetime');
  }
});
