#import "RepBreakVideoShare.h"

#import <AVFoundation/AVFoundation.h>
#import <AVKit/AVKit.h>
#import <Photos/Photos.h>
#import <React/RCTLog.h>

static NSTimeInterval const WPShareFileTTL = 24 * 60 * 60;

@interface RepBreakVideoShare () <UIVideoEditorControllerDelegate>
@property(nonatomic, copy) RCTPromiseResolveBlock resolve;
@property(nonatomic, copy) RCTPromiseRejectBlock reject;
@property(nonatomic, copy) NSString *brandText;
@property(nonatomic, copy) NSString *chooserTitle;
@property(nonatomic, strong) AVAssetExportSession *exportSession;
@property(nonatomic, strong) NSURL *sourceURL;
@property(nonatomic, strong) NSURL *previewURL;
@property(nonatomic, strong) UINavigationController *previewNavigation;
@property(nonatomic, strong) AVPlayerViewController *previewPlayer;
@property(nonatomic, strong) UIViewController *ownedController;
@property(nonatomic, strong) NSUUID *operation;
@property(nonatomic, assign) BOOL saveLocally;
@property(nonatomic, assign) BOOL savedLocally;
@property(nonatomic, assign) BOOL saving;
@property(nonatomic, assign) BOOL busy;
@end

@implementation RepBreakVideoShare

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup { return YES; }

- (instancetype)init {
  if ((self = [super init])) {
    [self cleanupStaleFiles];
  }
  return self;
}

- (NSURL *)shareDirectory {
  NSURL *caches = [[[NSFileManager defaultManager] URLsForDirectory:NSCachesDirectory
                                                           inDomains:NSUserDomainMask] firstObject];
  NSURL *directory = [caches URLByAppendingPathComponent:@"RepBreakVideoShares" isDirectory:YES];
  [[NSFileManager defaultManager] createDirectoryAtURL:directory
                           withIntermediateDirectories:YES attributes:nil error:nil];
  return directory;
}

- (void)cleanupStaleFiles {
  NSURL *directory = [self shareDirectory];
  NSArray<NSURL *> *files = [[NSFileManager defaultManager] contentsOfDirectoryAtURL:directory
                                   includingPropertiesForKeys:@[NSURLContentModificationDateKey]
                                                      options:0 error:nil];
  NSDate *cutoff = [NSDate dateWithTimeIntervalSinceNow:-WPShareFileTTL];
  for (NSURL *file in files) {
    NSDate *modified = nil;
    [file getResourceValue:&modified forKey:NSURLContentModificationDateKey error:nil];
    if (modified && [modified compare:cutoff] == NSOrderedAscending) {
      [[NSFileManager defaultManager] removeItemAtURL:file error:nil];
    }
  }
}

RCT_EXPORT_METHOD(start:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
  dispatch_async(dispatch_get_main_queue(), ^{
    if (self.busy) {
      reject(@"E_BUSY", @"A video is already being prepared.", nil);
      return;
    }
    self.busy = YES;
    self.operation = NSUUID.UUID;
    self.saveLocally = [options[@"saveLocally"] boolValue];
    self.savedLocally = NO;
    self.saving = NO;
    self.resolve = resolve;
    self.reject = reject;
    self.brandText = [options[@"brandText"] isKindOfClass:NSString.class] ? options[@"brandText"] : @"RepBreak";
    self.chooserTitle = [options[@"chooserTitle"] isKindOfClass:NSString.class] ? options[@"chooserTitle"] : @"Share video";
    [self cleanupStaleFiles];
    [self showSourceChooser];
  });
}

RCT_EXPORT_METHOD(cancel:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject) {
  dispatch_async(dispatch_get_main_queue(), ^{
    if (self.saving) {
      reject(@"E_SAVING", @"Please wait for the video to finish saving to Photos.", nil);
      return;
    }
    [self cancelPreview];
    resolve([NSNull null]);
  });
}

- (void)showSourceChooser {
  UIViewController *presenter = RCTPresentedViewController();
  if (!presenter) {
    [self fail:@"E_UNAVAILABLE" message:@"Video sharing is unavailable right now." error:nil];
    return;
  }
  UIAlertController *sheet = [UIAlertController alertControllerWithTitle:@"Share a workout video"
    message:@"Choose an existing video or record a new one."
    preferredStyle:UIAlertControllerStyleActionSheet];
  [sheet addAction:[UIAlertAction actionWithTitle:@"Choose video" style:UIAlertActionStyleDefault handler:^(__unused UIAlertAction *action) {
    [self presentPickerForSource:UIImagePickerControllerSourceTypePhotoLibrary];
  }]];
  if ([UIImagePickerController isSourceTypeAvailable:UIImagePickerControllerSourceTypeCamera]) {
    [sheet addAction:[UIAlertAction actionWithTitle:@"Record video" style:UIAlertActionStyleDefault handler:^(__unused UIAlertAction *action) {
      [self requestCameraAndPresent];
    }]];
  }
  [sheet addAction:[UIAlertAction actionWithTitle:@"Cancel" style:UIAlertActionStyleCancel handler:^(__unused UIAlertAction *action) {
    [self finishCancelled];
  }]];
  UIPopoverPresentationController *popover = sheet.popoverPresentationController;
  popover.sourceView = presenter.view;
  popover.sourceRect = CGRectMake(CGRectGetMidX(presenter.view.bounds), CGRectGetMaxY(presenter.view.bounds) - 1, 1, 1);
  self.ownedController = sheet;
  [presenter presentViewController:sheet animated:YES completion:nil];
}

- (void)requestCameraAndPresent {
  AVAuthorizationStatus status = [AVCaptureDevice authorizationStatusForMediaType:AVMediaTypeVideo];
  if (status == AVAuthorizationStatusDenied || status == AVAuthorizationStatusRestricted) {
    [self fail:@"E_PERMISSION" message:@"Camera access was denied. Enable it in Settings or choose a video." error:nil];
    return;
  }
  if (status == AVAuthorizationStatusNotDetermined) {
    [AVCaptureDevice requestAccessForMediaType:AVMediaTypeVideo completionHandler:^(BOOL granted) {
      dispatch_async(dispatch_get_main_queue(), ^{
        if (granted) [self presentPickerForSource:UIImagePickerControllerSourceTypeCamera];
        else [self fail:@"E_PERMISSION" message:@"Camera access was denied. You can still choose an existing video." error:nil];
      });
    }];
  } else {
    [self presentPickerForSource:UIImagePickerControllerSourceTypeCamera];
  }
}

- (void)presentPickerForSource:(UIImagePickerControllerSourceType)source {
  if (![UIImagePickerController isSourceTypeAvailable:source]) {
    [self fail:@"E_SOURCE_UNAVAILABLE" message:@"That video source is not available on this device." error:nil];
    return;
  }
  UIImagePickerController *picker = [UIImagePickerController new];
  picker.delegate = self;
  self.ownedController = picker;
  picker.sourceType = source;
  picker.mediaTypes = @[@"public.movie"];
  picker.videoQuality = UIImagePickerControllerQualityTypeHigh;
  [RCTPresentedViewController() presentViewController:picker animated:YES completion:nil];
}

- (void)imagePickerControllerDidCancel:(UIImagePickerController *)picker {
  [picker dismissViewControllerAnimated:YES completion:^{ [self finishCancelled]; }];
}

- (void)imagePickerController:(UIImagePickerController *)picker didFinishPickingMediaWithInfo:(NSDictionary<UIImagePickerControllerInfoKey,id> *)info {
  NSURL *sourceURL = info[UIImagePickerControllerMediaURL];
  [picker dismissViewControllerAnimated:YES completion:^{
    if (!sourceURL) {
      [self fail:@"E_INPUT" message:@"The selected video could not be read." error:nil];
      return;
    }
    self.sourceURL = sourceURL;
    [self presentEditor:sourceURL];
  }];
}

// Apple's editor provides a playable preview and draggable trim handles.
// Its Save action writes a temporary edited movie, never overwrites the original.
- (void)presentEditor:(NSURL *)sourceURL {
  if (!self.busy) return;
  if (![UIVideoEditorController canEditVideoAtPath:sourceURL.path]) {
    [self fail:@"E_EDIT" message:@"This video cannot be trimmed. Choose another video." error:nil];
    return;
  }
  UIVideoEditorController *editor = [UIVideoEditorController new];
  editor.videoPath = sourceURL.path;
  editor.videoQuality = UIImagePickerControllerQualityTypeHigh;
  editor.delegate = self;
  editor.modalPresentationStyle = UIModalPresentationFullScreen;
  self.ownedController = editor;
  [RCTPresentedViewController() presentViewController:editor animated:YES completion:nil];
}

- (void)videoEditorController:(UIVideoEditorController *)editor didSaveEditedVideoToPath:(NSString *)path {
  NSUUID *operation = self.operation;
  [editor dismissViewControllerAnimated:YES completion:^{
    if (self.operation != operation || !self.busy) return;
    [self exportVideo:[NSURL fileURLWithPath:path]];
  }];
}

- (void)videoEditorControllerDidCancel:(UIVideoEditorController *)editor {
  [editor dismissViewControllerAnimated:YES completion:^{ [self finishCancelled]; }];
}

- (void)videoEditorController:(UIVideoEditorController *)editor didFailWithError:(NSError *)error {
  [editor dismissViewControllerAnimated:YES completion:^{
    [self fail:@"E_EDIT" message:@"Could not trim this video. Please try another video." error:error];
  }];
}

- (void)presentPreview:(NSURL *)output {
  self.previewURL = output;
  AVPlayerViewController *player = [AVPlayerViewController new];
  player.player = [AVPlayer playerWithURL:output];
  player.title = @"Preview video";
  player.navigationItem.leftBarButtonItem = [[UIBarButtonItem alloc] initWithBarButtonSystemItem:UIBarButtonSystemItemCancel target:self action:@selector(cancelPreview)];
  player.navigationItem.rightBarButtonItem = [[UIBarButtonItem alloc] initWithTitle:(self.saveLocally ? @"Save and share" : @"Share on social") style:UIBarButtonItemStyleDone target:self action:@selector(confirmPreview)];
  UIBarButtonItem *trim = [[UIBarButtonItem alloc] initWithTitle:@"Trim again" style:UIBarButtonItemStylePlain target:self action:@selector(trimAgain)];
  player.toolbarItems = @[trim];
  UINavigationController *navigation = [[UINavigationController alloc] initWithRootViewController:player];
  navigation.toolbarHidden = NO;
  navigation.modalPresentationStyle = UIModalPresentationFullScreen;
  self.previewPlayer = player;
  self.previewNavigation = navigation;
  self.ownedController = navigation;
  [RCTPresentedViewController() presentViewController:navigation animated:YES completion:nil];
}

- (void)trimAgain {
  if (self.saving) return;
  [self.previewPlayer.player pause];
  [self.previewNavigation dismissViewControllerAnimated:YES completion:^{
    [self presentEditor:self.sourceURL];
  }];
}

- (void)cancelPreview {
  if (self.saving) return;
  [self.exportSession cancelExport];
  [self.previewPlayer.player pause];
  [self.ownedController dismissViewControllerAnimated:YES completion:nil];
  [self finishCancelled];
}

- (void)setPreviewSaving:(BOOL)saving {
  self.saving = saving;
  self.previewPlayer.navigationItem.leftBarButtonItem.enabled = !saving;
  self.previewPlayer.navigationItem.rightBarButtonItem.enabled = !saving;
  self.previewPlayer.toolbarItems.firstObject.enabled = !saving;
  self.previewPlayer.title = saving ? @"Saving to Photos…" : @"Preview video";
}

- (void)confirmPreview {
  if (self.saving || !self.busy) return;
  [self.previewPlayer.player pause];
  NSURL *output = self.previewURL;
  if (!self.saveLocally || self.savedLocally) {
    [self openShareFromPreview:output];
    return;
  }
  [self setPreviewSaving:YES];
  NSUUID *operation = self.operation;
  void (^authorized)(PHAuthorizationStatus) = ^(PHAuthorizationStatus status) {
    dispatch_async(dispatch_get_main_queue(), ^{
      if (self.operation != operation || !self.busy) return;
      if (status != PHAuthorizationStatusAuthorized && status != PHAuthorizationStatusLimited) {
        [self showSaveError:@"Photos access was not allowed. Enable it in Settings and retry, or share without saving."];
        return;
      }
      [[PHPhotoLibrary sharedPhotoLibrary] performChanges:^{
        [PHAssetChangeRequest creationRequestForAssetFromVideoAtFileURL:output];
      } completionHandler:^(BOOL success, NSError *error) {
        dispatch_async(dispatch_get_main_queue(), ^{
          if (self.operation != operation || !self.busy) return;
          if (!success) {
            [self showSaveError:@"The video could not be saved to Photos. Check available storage and retry, or share without saving."];
            return;
          }
          self.savedLocally = YES;
          [self setPreviewSaving:NO];
          [self openShareFromPreview:output];
        });
      }];
    });
  };
  if (@available(iOS 14, *)) {
    [PHPhotoLibrary requestAuthorizationForAccessLevel:PHAccessLevelAddOnly handler:authorized];
  } else {
    [PHPhotoLibrary requestAuthorization:authorized];
  }
}

- (void)showSaveError:(NSString *)message {
  [self setPreviewSaving:NO];
  UIAlertController *alert = [UIAlertController alertControllerWithTitle:@"Video not saved" message:message preferredStyle:UIAlertControllerStyleAlert];
  [alert addAction:[UIAlertAction actionWithTitle:@"Back to preview" style:UIAlertActionStyleCancel handler:nil]];
  [alert addAction:[UIAlertAction actionWithTitle:@"Share without saving" style:UIAlertActionStyleDefault handler:^(__unused UIAlertAction *action) {
    [self openShareFromPreview:self.previewURL];
  }]];
  [self.previewNavigation presentViewController:alert animated:YES completion:nil];
}

- (void)openShareFromPreview:(NSURL *)output {
  self.previewPlayer.navigationItem.rightBarButtonItem.enabled = NO;
  NSUUID *operation = self.operation;
  [self.previewNavigation dismissViewControllerAnimated:YES completion:^{
    if (self.operation == operation && self.busy) [self presentShareSheet:output];
  }];
}

- (void)releasePreview {
  [self.previewPlayer.player pause];
  self.previewPlayer.player = nil;
  self.previewPlayer = nil;
  self.previewNavigation = nil;
  self.previewURL = nil;
  self.sourceURL = nil;
  self.ownedController = nil;
  self.operation = nil;
  self.saving = NO;
}

- (void)exportVideo:(NSURL *)sourceURL {
  AVURLAsset *asset = [AVURLAsset URLAssetWithURL:sourceURL options:nil];
  AVAssetTrack *track = [[asset tracksWithMediaType:AVMediaTypeVideo] firstObject];
  if (!track) {
    [self fail:@"E_INPUT" message:@"The selected file does not contain video." error:nil];
    return;
  }
  CGSize natural = track.naturalSize;
  CGAffineTransform preferred = track.preferredTransform;
  CGRect transformed = CGRectApplyAffineTransform((CGRect){CGPointZero, natural}, preferred);
  CGSize renderSize = CGSizeMake(fabs(transformed.size.width), fabs(transformed.size.height));

  AVMutableVideoComposition *composition = [AVMutableVideoComposition videoComposition];
  composition.renderSize = renderSize;
  float fps = track.nominalFrameRate > 0 ? MIN(track.nominalFrameRate, 60) : 30;
  composition.frameDuration = CMTimeMake(1, (int32_t)lrintf(fps));
  AVMutableVideoCompositionInstruction *instruction = [AVMutableVideoCompositionInstruction videoCompositionInstruction];
  instruction.timeRange = CMTimeRangeMake(kCMTimeZero, asset.duration);
  AVMutableVideoCompositionLayerInstruction *layerInstruction = [AVMutableVideoCompositionLayerInstruction videoCompositionLayerInstructionWithAssetTrack:track];
  CGAffineTransform normalized = preferred;
  normalized.tx -= transformed.origin.x;
  normalized.ty -= transformed.origin.y;
  [layerInstruction setTransform:normalized atTime:kCMTimeZero];
  instruction.layerInstructions = @[layerInstruction];
  composition.instructions = @[instruction];

  CALayer *videoLayer = [CALayer layer];
  videoLayer.frame = (CGRect){CGPointZero, renderSize};
  CALayer *parentLayer = [CALayer layer];
  parentLayer.frame = videoLayer.frame;
  [parentLayer addSublayer:videoLayer];
  CGFloat inset = MAX(18, MIN(renderSize.width, renderSize.height) * 0.035);
  CGFloat height = MAX(48, renderSize.height * 0.075);
  CATextLayer *text = [CATextLayer layer];
  text.string = self.brandText;
  text.font = (__bridge CFTypeRef)@"AvenirNext-Heavy";
  text.fontSize = height * 0.48;
  text.foregroundColor = UIColor.whiteColor.CGColor;
  text.backgroundColor = [UIColor colorWithRed:0.16 green:0.48 blue:0.95 alpha:0.88].CGColor;
  text.cornerRadius = height * 0.22;
  text.alignmentMode = kCAAlignmentCenter;
  text.contentsScale = UIScreen.mainScreen.scale;
  text.frame = CGRectMake(inset, MAX(inset, renderSize.height * 0.15), MIN(renderSize.width - inset * 2, height * 4.2), height);
  [parentLayer addSublayer:text];
  composition.animationTool = [AVVideoCompositionCoreAnimationTool videoCompositionCoreAnimationToolWithPostProcessingAsVideoLayer:videoLayer inLayer:parentLayer];

  NSURL *output = [[self shareDirectory] URLByAppendingPathComponent:[NSString stringWithFormat:@"repbreak-%@.mp4", NSUUID.UUID.UUIDString]];
  AVAssetExportSession *session = [[AVAssetExportSession alloc] initWithAsset:asset presetName:AVAssetExportPresetHighestQuality];
  if (!session) {
    [self fail:@"E_EXPORT" message:@"This video format cannot be exported." error:nil];
    return;
  }
  self.exportSession = session;
  session.outputURL = output;
  session.outputFileType = AVFileTypeMPEG4;
  session.shouldOptimizeForNetworkUse = YES;
  session.videoComposition = composition;
  [session exportAsynchronouslyWithCompletionHandler:^{
    dispatch_async(dispatch_get_main_queue(), ^{
      if (self.exportSession != session) {
        [[NSFileManager defaultManager] removeItemAtURL:output error:nil];
        return;
      }
      if (session.status == AVAssetExportSessionStatusCompleted) [self presentPreview:output];
      else if (session.status == AVAssetExportSessionStatusCancelled) {
        [[NSFileManager defaultManager] removeItemAtURL:output error:nil];
        [self finishCancelled];
      } else {
        [[NSFileManager defaultManager] removeItemAtURL:output error:nil];
        [self fail:@"E_EXPORT" message:@"RepBreak could not export this video." error:session.error];
      }
    });
  }];
}

- (void)presentShareSheet:(NSURL *)output {
  UIActivityViewController *share = [[UIActivityViewController alloc] initWithActivityItems:@[output] applicationActivities:nil];
  share.title = self.chooserTitle;
  UIPopoverPresentationController *popover = share.popoverPresentationController;
  UIViewController *presenter = RCTPresentedViewController();
  popover.sourceView = presenter.view;
  popover.sourceRect = CGRectMake(CGRectGetMidX(presenter.view.bounds), CGRectGetMidY(presenter.view.bounds), 1, 1);
  share.completionWithItemsHandler = ^(__unused UIActivityType type, BOOL completed, __unused NSArray *items, NSError *error) {
    if (error) [self fail:@"E_SHARE" message:@"The share sheet could not send the video." error:error];
    else if (!completed) [self finishCancelled];
    else [self finish:@{ @"status": @"shared", @"outputUri": output.absoluteString, @"savedLocally": @(self.savedLocally) }];
  };
  [presenter presentViewController:share animated:YES completion:nil];
}

- (void)finishCancelled { [self finish:@{ @"status": @"cancelled", @"savedLocally": @(self.savedLocally) }]; }
- (void)finish:(NSDictionary *)result {
  if (!self.busy) return;
  RCTPromiseResolveBlock resolve = self.resolve;
  self.busy = NO; self.resolve = nil; self.reject = nil; self.exportSession = nil;
  [self releasePreview];
  resolve(result);
}
- (void)fail:(NSString *)code message:(NSString *)message error:(NSError *)error {
  if (!self.busy) return;
  RCTPromiseRejectBlock reject = self.reject;
  self.busy = NO; self.resolve = nil; self.reject = nil; self.exportSession = nil;
  [self releasePreview];
  reject(code, message, error);
}

@end
