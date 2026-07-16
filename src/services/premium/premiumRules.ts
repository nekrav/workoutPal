export const PREMIUM_PRODUCT_ID =
  'com.milleniumgroup.workoutpal.premium.lifetime';

export const FREE_DAILY_PLAN_LIMIT = 2;

export type DailyPlanAccessReason =
  | 'account-required'
  | 'premium-required'
  | null;

export type PremiumFeatureKey =
  | 'advanced-coach'
  | 'adaptive-progression'
  | 'deep-stats';

export type PremiumFeatureAccess = {
  allowed: boolean;
  reason: 'premium-required' | null;
  label: string;
};

export type DailyPlanCreationAccess = {
  allowed: boolean;
  reason: DailyPlanAccessReason;
};

export function premiumFeatureAccess(options: {
  isPremium: boolean;
  feature: PremiumFeatureKey;
}): PremiumFeatureAccess {
  if (options.isPremium) {
    return {allowed: true, reason: null, label: 'Premium active'};
  }

  const labels: Record<PremiumFeatureKey, string> = {
    'advanced-coach': 'Premium unlocks deeper coach reasoning.',
    'adaptive-progression': 'Premium unlocks automatic progression tuning.',
    'deep-stats': 'Premium unlocks advanced stats insights.',
  };

  return {
    allowed: false,
    reason: 'premium-required',
    label: labels[options.feature],
  };
}

export function dailyPlanCreationAccess(options: {
  isSignedIn: boolean;
  isPremium: boolean;
  existingPlanCount: number;
  isEditing: boolean;
}): DailyPlanCreationAccess {
  if (
    options.isEditing ||
    options.isPremium ||
    options.existingPlanCount < FREE_DAILY_PLAN_LIMIT
  ) {
    return {allowed: true, reason: null};
  }

  return {
    allowed: false,
    reason: options.isSignedIn ? 'premium-required' : 'account-required',
  };
}

export function hasLifetimePurchase(
  purchases: ReadonlyArray<{productId: string}>,
): boolean {
  return purchases.some(purchase => purchase.productId === PREMIUM_PRODUCT_ID);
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
