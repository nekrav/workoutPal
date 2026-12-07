const fs = require('fs');
const path = require('path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

it('uses the Daily Spark status-bar glyph in both reminder flows', () => {
  const source = read('src/services/notifications.ts');
  expect(source.match(/smallIcon: 'ic_stat_repbreak'/g)).toHaveLength(2);
  expect(source).not.toContain("smallIcon: 'ic_launcher'");
});

it('includes the brand mark in Home and the native launch screen', () => {
  expect(read('src/screens/HomeScreen.tsx')).toContain('<BrandMark />');
  const launch = read('ios/RepBreak/LaunchScreen.storyboard');
  expect(launch).toContain('image="BrandMark"');
  expect(launch).not.toContain('Powered by React Native');
});

it('keeps every iOS startup stage on the landing-page launch palette', () => {
  const landing = read('server/src/public/landing/landing.css');
  const launch = read('ios/RepBreak/LaunchScreen.storyboard');
  const appDelegate = read('ios/RepBreak/AppDelegate.mm');
  const app = read('App.tsx');

  expect(landing).toContain('--rb-cream:#fffbf8');
  expect(landing).toContain('--rb-plum:#33263b');
  expect(launch).toContain('image="BrandMark"');
  expect(launch).toContain('red="1" green="0.9843137255" blue="0.9725490196"');
  expect(launch).not.toContain('systemBackgroundColor');
  expect(launch).not.toContain('labelColor');
  expect(appDelegate).toContain('green:251.0 / 255.0');
  expect(appDelegate).toContain('blue:248.0 / 255.0');
  expect(appDelegate).toContain('storyboardWithName:@"LaunchScreen"');
  expect(appDelegate).toContain('reactRootView.loadingView = launchView');
  expect(appDelegate).toContain('reactRootView.loadingViewFadeDelay = 0');
  expect(appDelegate).toContain('reactRootView.loadingViewFadeDuration = 0');
  expect(app).toContain("const LAUNCH_BACKGROUND = '#FFFBF8'");
  expect(app).toContain('<BrandMark size={144} />');
});
