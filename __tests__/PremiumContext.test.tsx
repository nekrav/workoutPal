import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import type {Product, Purchase, PurchaseError} from 'react-native-iap';

const mockInitConnection = jest.fn();
const mockEndConnection = jest.fn();
const mockGetProducts = jest.fn();
const mockGetAvailablePurchases = jest.fn();
const mockRequestPurchase = jest.fn();
const mockFinishTransaction = jest.fn();
let mockPurchaseUpdated: ((purchase: Purchase) => void) | undefined;
let mockPurchaseError: ((error: PurchaseError) => void) | undefined;
const mockAccount = {
  id: 'account-1',
  displayName: 'Ada',
  email: 'ada@example.com',
  createdAt: '2026-01-01T00:00:00.000Z',
};

jest.mock('react-native-iap', () => ({
  initConnection: (...args: unknown[]) => mockInitConnection(...args),
  endConnection: (...args: unknown[]) => mockEndConnection(...args),
  getProducts: (...args: unknown[]) => mockGetProducts(...args),
  getAvailablePurchases: (...args: unknown[]) =>
    mockGetAvailablePurchases(...args),
  requestPurchase: (...args: unknown[]) => mockRequestPurchase(...args),
  finishTransaction: (...args: unknown[]) => mockFinishTransaction(...args),
  purchaseUpdatedListener: (listener: (purchase: Purchase) => void) => {
    mockPurchaseUpdated = listener;
    return {remove: jest.fn()};
  },
  purchaseErrorListener: (listener: (error: PurchaseError) => void) => {
    mockPurchaseError = listener;
    return {remove: jest.fn()};
  },
}));

jest.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    status: 'signedIn',
    account: mockAccount,
  }),
}));

jest.mock('../src/services/api/authApi', () => ({
  OFFLINE_ADMIN_ACCOUNT_ID: 'offline-admin',
  USE_MOCK_BACKEND: false,
}));

const mockFetchPremiumEntitlement = jest.fn();
const mockVerifyPremiumPurchase = jest.fn();
jest.mock('../src/services/premium/premiumApi', () => ({
  fetchPremiumEntitlement: (...args: unknown[]) =>
    mockFetchPremiumEntitlement(...args),
  verifyPremiumPurchase: (...args: unknown[]) =>
    mockVerifyPremiumPurchase(...args),
}));

jest.mock('../src/database/workoutDatabase', () => ({
  getSetting: jest.fn(),
  setSetting: jest.fn(),
}));

import {
  PremiumProvider,
  usePremium,
} from '../src/services/premium/PremiumContext';
import {IOS_PREMIUM_PRODUCT_ID} from '../src/services/premium/premiumRules';

const PREMIUM_PRODUCT_ID = IOS_PREMIUM_PRODUCT_ID;

type PremiumValue = ReturnType<typeof usePremium>;
let latest: PremiumValue;

const product = {
  productId: PREMIUM_PRODUCT_ID,
  localizedPrice: '$19.99',
  type: 'inapp',
} as Product;

function Probe(): JSX.Element {
  latest = usePremium();
  return <></>;
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('PremiumProvider purchase flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPurchaseUpdated = undefined;
    mockPurchaseError = undefined;
    mockInitConnection.mockResolvedValue(true);
    mockEndConnection.mockResolvedValue(undefined);
    mockGetProducts.mockResolvedValue([product]);
    mockGetAvailablePurchases.mockResolvedValue([]);
    mockRequestPurchase.mockResolvedValue(undefined);
    mockFinishTransaction.mockResolvedValue(undefined);
    mockFetchPremiumEntitlement.mockResolvedValue({
      active: false,
      productId: null,
      platform: null,
    });
    mockVerifyPremiumPurchase.mockResolvedValue({
      active: true,
      productId: PREMIUM_PRODUCT_ID,
      platform: 'ios',
    });
  });

  it('exposes only the localized store price and stays busy until verification finishes', async () => {
    let completeVerification: ((value: unknown) => void) | undefined;
    mockVerifyPremiumPurchase.mockImplementation(
      () =>
        new Promise(resolve => {
          completeVerification = resolve;
        }),
    );

    await act(async () => {
      TestRenderer.create(
        <PremiumProvider>
          <Probe />
        </PremiumProvider>,
      );
    });
    await flush();

    expect(latest.storeStatus).toBe('available');
    expect(latest.localizedPrice).toBe('$19.99');

    await act(async () => latest.purchase());
    expect(latest.operation).toBe('purchasing');
    expect(mockRequestPurchase).toHaveBeenCalledWith(
      expect.objectContaining({sku: PREMIUM_PRODUCT_ID}),
    );

    act(() => {
      mockPurchaseUpdated?.({
        productId: PREMIUM_PRODUCT_ID,
        transactionId: 'apple-transaction-1',
        transactionDate: Date.now(),
        transactionReceipt: 'real-store-receipt',
      });
    });
    expect(latest.operation).toBe('verifying');
    expect(mockFinishTransaction).not.toHaveBeenCalled();

    await act(async () => {
      completeVerification?.({
        active: true,
        productId: PREMIUM_PRODUCT_ID,
        platform: 'ios',
      });
      await Promise.resolve();
    });
    expect(latest.isPremium).toBe(true);
    expect(latest.operation).toBe('idle');
    expect(mockFinishTransaction).toHaveBeenCalledWith(
      expect.objectContaining({isConsumable: false}),
    );
  });

  it('clears busy state without showing an error when the user cancels', async () => {
    await act(async () => {
      TestRenderer.create(
        <PremiumProvider>
          <Probe />
        </PremiumProvider>,
      );
    });
    await flush();
    await act(async () => latest.purchase());

    act(() => {
      mockPurchaseError?.({
        code: 'E_USER_CANCELLED',
        message: 'Cancelled',
        responseCode: 1,
        debugMessage: '',
        productId: PREMIUM_PRODUCT_ID,
      } as unknown as PurchaseError);
    });

    expect(latest.operation).toBe('idle');
    expect(latest.error).toBeNull();
  });

  it('offers a retry when the store does not return the configured product', async () => {
    mockGetProducts.mockResolvedValueOnce([]).mockResolvedValueOnce([product]);
    await act(async () => {
      TestRenderer.create(
        <PremiumProvider>
          <Probe />
        </PremiumProvider>,
      );
    });
    await flush();
    expect(latest.storeStatus).toBe('unavailable');
    expect(latest.localizedPrice).toBeNull();

    act(() => latest.retryStore());
    await flush();

    expect(mockGetProducts).toHaveBeenCalledTimes(2);
    expect(latest.storeStatus).toBe('available');
    expect(latest.localizedPrice).toBe('$19.99');
  });

  it('restores, verifies, and finishes the lifetime transaction', async () => {
    const restoredPurchase = {
      productId: PREMIUM_PRODUCT_ID,
      transactionId: 'restored-transaction',
      transactionDate: Date.now(),
      transactionReceipt: 'restored-receipt',
    } as Purchase;
    mockGetAvailablePurchases.mockResolvedValue([restoredPurchase]);
    await act(async () => {
      TestRenderer.create(
        <PremiumProvider>
          <Probe />
        </PremiumProvider>,
      );
    });
    await flush();

    await act(async () => latest.restore());

    expect(mockVerifyPremiumPurchase).toHaveBeenCalledWith(restoredPurchase);
    expect(mockFinishTransaction).toHaveBeenCalledWith({
      purchase: restoredPurchase,
      isConsumable: false,
    });
    expect(latest.isPremium).toBe(true);
    expect(latest.operation).toBe('idle');
  });

  it('does not finish or grant a transaction with a mismatched verified entitlement', async () => {
    mockVerifyPremiumPurchase.mockResolvedValue({
      active: true,
      productId: 'another.product',
      platform: 'ios',
    });
    await act(async () => {
      TestRenderer.create(
        <PremiumProvider>
          <Probe />
        </PremiumProvider>,
      );
    });
    await flush();

    act(() => {
      mockPurchaseUpdated?.({
        productId: PREMIUM_PRODUCT_ID,
        transactionId: 'mismatched-entitlement',
        transactionDate: Date.now(),
        transactionReceipt: 'receipt',
      });
    });
    await flush();

    expect(latest.isPremium).toBe(false);
    expect(latest.error).toContain('could not be verified');
    expect(mockFinishTransaction).not.toHaveBeenCalled();
  });
});
