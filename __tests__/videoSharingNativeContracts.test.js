import fs from 'fs';
import path from 'path';

const root = path.join(
  __dirname,
  '../packages/react-native-repbreak-video-share',
);
const ios = fs.readFileSync(
  path.join(root, 'ios/RepBreakVideoShare.m'),
  'utf8',
);
const android = fs.readFileSync(
  path.join(
    root,
    'android/src/main/java/com/repbreak/videoshare/RepBreakVideoShareModule.java',
  ),
  'utf8',
);

// Static bridge guards complement native builds; these are not device export tests.
it('routes picked videos through the native trim editor and branded preview', () => {
  expect(ios).toContain('[self presentEditor:sourceURL]');
  expect(ios).toContain('UIVideoEditorController *editor');
  expect(ios).toContain('[self presentPreview:output]');
  expect(ios).toContain('AVPlayerViewController');
});
it('saves only on confirmation using add-only Photos permission', () => {
  expect(ios).toContain('PHAccessLevelAddOnly');
  expect(ios).toContain('creationRequestForAssetFromVideoAtFileURL:output');
  expect(ios).toContain('if (!self.saveLocally || self.savedLocally)');
  expect(ios).toContain('@"savedLocally": @(self.savedLocally)');
});
it('runs Android bridge operations on the same UI queue as Transformer', () => {
  expect(android).toContain(
    'UiThreadUtil.runOnUiThread(() -> cancelOnUiThread(promise))',
  );
});
it('ignores stale iOS export callbacks after cancellation or a new operation', () => {
  expect(ios).toContain('if (self.exportSession != session)');
});
it('declares permission for the iOS Save Video share activity', () => {
  const plist = fs.readFileSync(
    path.join(__dirname, '../ios/RepBreak/Info.plist'),
    'utf8',
  );
  expect(plist).toContain('NSPhotoLibraryAddUsageDescription');
});
