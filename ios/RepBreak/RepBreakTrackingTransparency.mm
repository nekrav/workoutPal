#import <React/RCTBridgeModule.h>
#import <UIKit/UIKit.h>
#import <AppTrackingTransparency/AppTrackingTransparency.h>

@interface RepBreakTrackingTransparency : NSObject <RCTBridgeModule>
@end

@implementation RepBreakTrackingTransparency

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup { return YES; }

static NSString *RBTrackingStatus(ATTrackingManagerAuthorizationStatus status) {
  switch (status) {
    case ATTrackingManagerAuthorizationStatusAuthorized: return @"authorized";
    case ATTrackingManagerAuthorizationStatusDenied: return @"denied";
    case ATTrackingManagerAuthorizationStatusRestricted: return @"restricted";
    case ATTrackingManagerAuthorizationStatusNotDetermined: return @"notDetermined";
  }
  return @"unavailable";
}

RCT_REMAP_METHOD(getStatus, getStatusWithResolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
  if (@available(iOS 14, *)) {
    resolve(RBTrackingStatus(ATTrackingManager.trackingAuthorizationStatus));
  } else {
    resolve(@"unavailable");
  }
}

RCT_REMAP_METHOD(requestPermission, requestPermissionWithResolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
  dispatch_async(dispatch_get_main_queue(), ^{
    if (@available(iOS 14, *)) {
    ATTrackingManagerAuthorizationStatus current = ATTrackingManager.trackingAuthorizationStatus;
    if (current != ATTrackingManagerAuthorizationStatusNotDetermined ||
        UIApplication.sharedApplication.applicationState != UIApplicationStateActive) {
      resolve(RBTrackingStatus(current));
      return;
    }
    [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:^(ATTrackingManagerAuthorizationStatus status) {
      resolve(RBTrackingStatus(status));
    }];
    } else {
      resolve(@"unavailable");
    }
  });
}

@end
