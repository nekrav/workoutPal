#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>
#import <React/RCTRootView.h>

@implementation AppDelegate

- (UIView *)createRootViewWithBridge:(RCTBridge *)bridge
                          moduleName:(NSString *)moduleName
                           initProps:(NSDictionary *)initProps
{
  UIView *rootView = [super createRootViewWithBridge:bridge
                                          moduleName:moduleName
                                           initProps:initProps];

  // RCTAppDelegate replaces UIKit's launch screen before the first React frame.
  // Keep the same branded view mounted across that handoff; RCTRootView removes
  // its loadingView as soon as React content has actually appeared.
  if ([rootView isKindOfClass:[RCTRootView class]]) {
    UIStoryboard *launchStoryboard = [UIStoryboard storyboardWithName:@"LaunchScreen" bundle:nil];
    UIView *launchView = [launchStoryboard instantiateInitialViewController].view;
    launchView.frame = rootView.bounds;
    launchView.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;

    RCTRootView *reactRootView = (RCTRootView *)rootView;
    reactRootView.loadingView = launchView;
    reactRootView.loadingViewFadeDelay = 0;
    reactRootView.loadingViewFadeDuration = 0;
  }

  return rootView;
}

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  self.moduleName = @"RepBreak";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};

  BOOL didFinishLaunching = [super application:application didFinishLaunchingWithOptions:launchOptions];

  // Match the launch storyboard and JS loading state while React Native starts.
  UIColor *launchBackground = [UIColor colorWithRed:1.0
                                               green:251.0 / 255.0
                                                blue:248.0 / 255.0
                                               alpha:1.0];
  self.window.backgroundColor = launchBackground;
  self.window.rootViewController.view.backgroundColor = launchBackground;

  return didFinishLaunching;
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

/// This method controls whether the `concurrentRoot`feature of React18 is turned on or off.
///
/// @see: https://reactjs.org/blog/2022/03/29/react-v18.html
/// @note: This requires to be rendering on Fabric (i.e. on the New Architecture).
/// @return: `true` if the `concurrentRoot` feature is enabled. Otherwise, it returns `false`.
- (BOOL)concurrentRootEnabled
{
  return true;
}

@end
