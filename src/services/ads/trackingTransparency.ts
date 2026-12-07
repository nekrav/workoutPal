import {NativeModules, Platform} from 'react-native';

export type TrackingAuthorizationStatus =
  | 'authorized'
  | 'denied'
  | 'restricted'
  | 'notDetermined'
  | 'notApplicable'
  | 'unavailable';

type TrackingTransparencyModule = {
  getStatus(): Promise<TrackingAuthorizationStatus>;
  requestPermission(): Promise<TrackingAuthorizationStatus>;
};

function nativeModule(): TrackingTransparencyModule | null {
  return NativeModules.RepBreakTrackingTransparency ?? null;
}

/**
 * Android has no ATT gate. On iOS the native implementation requests only when
 * the app is active and the OS status is still notDetermined.
 */
export async function requestTrackingPermissionIfNeeded(): Promise<TrackingAuthorizationStatus> {
  if (Platform.OS !== 'ios') {
    return 'notApplicable';
  }
  const tracking = nativeModule();
  if (!tracking) {
    return 'unavailable';
  }
  const status = await tracking.getStatus();
  return status === 'notDetermined' ? tracking.requestPermission() : status;
}
