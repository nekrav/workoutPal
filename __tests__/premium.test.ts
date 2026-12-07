/**
 * @format
 */

import {
  ANDROID_PREMIUM_PRODUCT_ID,
  IOS_PREMIUM_PRODUCT_ID,
  hasLifetimePurchase,
  isCancelledPurchaseError,
  isPendingPurchase,
  premiumStorageKey,
  resolvePremiumStatus,
  mockBackendEnabledForBuild,
  premiumProductId,
} from '../src/services/premium/premiumRules';

describe('premium access rules', () => {
  it('uses the confirmed iOS product ID without changing Android', () => {
    expect(IOS_PREMIUM_PRODUCT_ID).toBe('repbreakliftime');
    expect(ANDROID_PREMIUM_PRODUCT_ID).toBe(
      'com.milleniumgroup.repbreak.premium.lifetime',
    );
    expect(premiumProductId('ios')).toBe('repbreakliftime');
    expect(premiumProductId('android')).toBe(ANDROID_PREMIUM_PRODUCT_ID);
  });

  it('recognizes only the lifetime product as premium', () => {
    expect(
      hasLifetimePurchase(
        [
          {productId: 'other.product'},
          {productId: IOS_PREMIUM_PRODUCT_ID},
        ],
        IOS_PREMIUM_PRODUCT_ID,
      ),
    ).toBe(true);
    expect(
      hasLifetimePurchase(
        [{productId: ANDROID_PREMIUM_PRODUCT_ID}],
        IOS_PREMIUM_PRODUCT_ID,
      ),
    ).toBe(false);
  });

  it('stores entitlement state per account', () => {
    expect(premiumStorageKey('user_123')).toBe('premium.lifetime.user_123');
  });

  it('never enables the mock backend for a release build', () => {
    expect(mockBackendEnabledForBuild(false)).toBe(false);
    expect(mockBackendEnabledForBuild(true)).toBe(true);
  });

  it('treats the production server as entitlement authority', () => {
    expect(
      resolvePremiumStatus({
        useMockBackend: false,
        cachedPremium: true,
        backendActive: false,
      }),
    ).toBe('free');
    expect(
      resolvePremiumStatus({
        useMockBackend: false,
        cachedPremium: true,
        backendActive: null,
      }),
    ).toBe('free');
    expect(
      resolvePremiumStatus({
        useMockBackend: false,
        cachedPremium: false,
        backendActive: true,
      }),
    ).toBe('premium');
  });

  it('keeps the offline admin premium even in release mode', () => {
    expect(
      resolvePremiumStatus({
        useMockBackend: false,
        cachedPremium: false,
        backendActive: false,
        isOfflineAdmin: true,
      }),
    ).toBe('premium');
  });

  it('uses the account-scoped cache only in debug mock mode', () => {
    expect(
      resolvePremiumStatus({
        useMockBackend: true,
        cachedPremium: true,
        backendActive: false,
      }),
    ).toBe('premium');
  });

  it('distinguishes cancellation and pending Play purchases', () => {
    expect(isCancelledPurchaseError({code: 'E_USER_CANCELLED'})).toBe(true);
    expect(isCancelledPurchaseError(new Error('cancel appears in copy'))).toBe(
      false,
    );
    expect(isPendingPurchase({purchaseStateAndroid: 2})).toBe(true);
    expect(isPendingPurchase({purchaseStateAndroid: 1})).toBe(false);
  });
});
