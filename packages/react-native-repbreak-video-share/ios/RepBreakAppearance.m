#import <React/RCTBridgeModule.h>
#import <UIKit/UIKit.h>

// Keep native pickers, video editor, keyboards, and share sheets in the app's
// explicitly selected appearance rather than the phone's system appearance.
@interface RepBreakAppearance : NSObject <RCTBridgeModule>
@end
@implementation RepBreakAppearance
RCT_EXPORT_MODULE();
+ (BOOL)requiresMainQueueSetup { return YES; }
RCT_EXPORT_METHOD(setMode:(NSString *)mode) {
  dispatch_async(dispatch_get_main_queue(), ^{
    if (@available(iOS 13.0, *)) {
      UIUserInterfaceStyle style = [mode isEqualToString:@"dark"] ? UIUserInterfaceStyleDark : UIUserInterfaceStyleLight;
      for (UIWindow *window in UIApplication.sharedApplication.windows) {
        window.overrideUserInterfaceStyle = style;
      }
    }
  });
}
@end
