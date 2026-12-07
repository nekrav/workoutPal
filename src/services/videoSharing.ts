import {NativeModules} from 'react-native';

export type VideoShareResult = {
  status: 'shared' | 'cancelled';
  outputUri?: string;
  savedLocally?: boolean;
};

type VideoShareNativeModule = {
  start(options: {
    brandText: string;
    chooserTitle: string;
    saveLocally: boolean;
  }): Promise<VideoShareResult>;
  cancel(): Promise<null>;
};

function nativeModule(): VideoShareNativeModule {
  const module = NativeModules.RepBreakVideoShare as
    | VideoShareNativeModule
    | undefined;
  if (!module) {
    throw new Error('Video sharing is unavailable on this device.');
  }
  return module;
}

export function startVideoShare(
  saveLocally = false,
): Promise<VideoShareResult> {
  return nativeModule().start({
    saveLocally,
    brandText: 'RepBreak',
    chooserTitle: 'Share your RepBreak video',
  });
}

export function cancelVideoShare(): Promise<null> {
  return nativeModule().cancel();
}
