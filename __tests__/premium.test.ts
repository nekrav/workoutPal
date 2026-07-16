/**
 * @format
 */

import {
  FREE_DAILY_PLAN_LIMIT,
  PREMIUM_PRODUCT_ID,
  dailyPlanCreationAccess,
  hasLifetimePurchase,
  premiumStorageKey,
  resolvePremiumStatus,
  mockBackendEnabledForBuild,
} from '../src/services/premium/premiumRules';

describe('premium access rules', () => {
  it('uses a stable non-consumable product identifier', () => {
    expect(PREMIUM_PRODUCT_ID).toBe(
      'com.milleniumgroup.workoutpal.premium.lifetime',
    );
  });

  it('allows two free daily workout plans', () => {
    expect(FREE_DAILY_PLAN_LIMIT).toBe(2);
    expect(
      dailyPlanCreationAccess({
        isSignedIn: false,
        isPremium: false,
        existingPlanCount: 1,
        isEditing: false,
      }),
    ).toEqual({allowed: true, reason: null});
  });

  it('requires account signup at the free limit when signed out', () => {
    expect(
      dailyPlanCreationAccess({
        isSignedIn: false,
        isPremium: false,
        existingPlanCount: 2,
        isEditing: false,
      }),
    ).toEqual({allowed: false, reason: 'account-required'});
  });

  it('requires premium at the free limit when signed in', () => {
    expect(
      dailyPlanCreationAccess({
        isSignedIn: true,
        isPremium: false,
        existingPlanCount: 2,
        isEditing: false,
      }),
    ).toEqual({allowed: false, reason: 'premium-required'});
  });

  it('allows premium accounts unlimited plans and always allows edits', () => {
    expect(
      dailyPlanCreationAccess({
        isSignedIn: true,
        isPremium: true,
        existingPlanCount: 20,
        isEditing: false,
      }),
    ).toEqual({allowed: true, reason: null});
    expect(
      dailyPlanCreationAccess({
        isSignedIn: true,
        isPremium: false,
        existingPlanCount: 2,
        isEditing: true,
      }),
    ).toEqual({allowed: true, reason: null});
  });

  it('recognizes only the lifetime product as premium', () => {
    expect(
      hasLifetimePurchase([
        {productId: 'other.product'},
        {productId: PREMIUM_PRODUCT_ID},
      ]),
    ).toBe(true);
    expect(hasLifetimePurchase([{productId: 'other.product'}])).toBe(false);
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
});
