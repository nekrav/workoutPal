import {Platform} from 'react-native';
import type {Purchase} from 'react-native-iap';

import {
  AUTH_BASE_URL,
  loadSessionToken,
  USE_MOCK_BACKEND,
} from '../api/authApi';
import {premiumProductId} from './premiumRules';

export type PremiumEntitlementResponse = {
  active: boolean;
  productId: string | null;
  platform: 'ios' | 'android' | null;
};

/**
 * Sends the store proof to RepBreak's backend. The backend, not this client,
 * decides whether a production purchase is genuine.
 */
export async function verifyPremiumPurchase(
  purchase: Purchase,
): Promise<PremiumEntitlementResponse> {
  if (USE_MOCK_BACKEND) {
    const expectedProductId = premiumProductId(
      Platform.OS === 'ios' ? 'ios' : 'android',
    );
    return {
      active: purchase.productId === expectedProductId,
      productId: purchase.productId,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
    };
  }

  const token = await loadSessionToken();
  if (!token) {
    throw new Error('Sign in before restoring or buying RepBreak Premium.');
  }

  const response = await fetch(`${AUTH_BASE_URL}/v1/purchases/verify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      platform: Platform.OS,
      productId: purchase.productId,
      transactionId: purchase.transactionId ?? null,
      receipt: purchase.transactionReceipt,
      purchaseToken: purchase.purchaseToken ?? null,
    }),
  });

  if (!response.ok) {
    throw new Error(
      response.status === 409
        ? 'This store purchase is already linked to another RepBreak account.'
        : 'RepBreak could not verify this store purchase.',
    );
  }

  return (await response.json()) as PremiumEntitlementResponse;
}

export async function fetchPremiumEntitlement(): Promise<PremiumEntitlementResponse> {
  if (USE_MOCK_BACKEND) {
    return {active: false, productId: null, platform: null};
  }

  const token = await loadSessionToken();
  if (!token) {
    return {active: false, productId: null, platform: null};
  }

  const response = await fetch(`${AUTH_BASE_URL}/v1/purchases/entitlement`, {
    headers: {Authorization: `Bearer ${token}`},
  });

  if (!response.ok) {
    throw new Error('RepBreak could not load your premium status.');
  }

  return (await response.json()) as PremiumEntitlementResponse;
}
