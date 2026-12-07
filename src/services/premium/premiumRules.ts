export const IOS_PREMIUM_PRODUCT_ID = 'repbreakliftime';
export const ANDROID_PREMIUM_PRODUCT_ID =
  'com.milleniumgroup.repbreak.premium.lifetime';

export function premiumProductId(platform: 'ios' | 'android'): string {
  return platform === 'ios'
    ? IOS_PREMIUM_PRODUCT_ID
    : ANDROID_PREMIUM_PRODUCT_ID;
}

export function hasLifetimePurchase(
  purchases: ReadonlyArray<{productId: string}>,
  expectedProductId: string,
): boolean {
  return purchases.some(purchase => purchase.productId === expectedProductId);
}

export function isCancelledPurchaseError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as {code?: unknown}).code === 'E_USER_CANCELLED'
  );
}

export function isPendingPurchase(purchase: {
  purchaseStateAndroid?: number;
}): boolean {
  return purchase.purchaseStateAndroid === 2;
}

export function premiumStorageKey(accountId: string): string {
  return `premium.lifetime.${accountId}`;
}

export function mockBackendEnabledForBuild(isDevelopment: boolean): boolean {
  return isDevelopment;
}

export function resolvePremiumStatus(options: {
  useMockBackend: boolean;
  cachedPremium: boolean;
  backendActive: boolean | null;
  isOfflineAdmin?: boolean;
}): 'free' | 'premium' {
  if (options.isOfflineAdmin) {
    return 'premium';
  }
  if (options.useMockBackend) {
    return options.cachedPremium ? 'premium' : 'free';
  }
  return options.backendActive === true ? 'premium' : 'free';
}
