import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {Platform} from 'react-native';
import {
  endConnection,
  finishTransaction,
  getAvailablePurchases,
  getProducts,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  type Product,
  type Purchase,
} from 'react-native-iap';

import {useAuth} from '../../auth/AuthContext';
import {getSetting, setSetting} from '../../database/workoutDatabase';
import {OFFLINE_ADMIN_ACCOUNT_ID, USE_MOCK_BACKEND} from '../api/authApi';
import {fetchPremiumEntitlement, verifyPremiumPurchase} from './premiumApi';
import {
  hasLifetimePurchase,
  PREMIUM_PRODUCT_ID,
  premiumStorageKey,
  resolvePremiumStatus,
} from './premiumRules';

type PremiumStatus = 'signedOut' | 'loading' | 'free' | 'premium';

type PremiumContextValue = {
  status: PremiumStatus;
  isPremium: boolean;
  localizedPrice: string | null;
  error: string | null;
  purchase: () => Promise<void>;
  restore: () => Promise<void>;
};

const PremiumContext = createContext<PremiumContextValue | null>(null);

function friendlyStoreError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'The store could not complete that request.';
}

export function PremiumProvider({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const {status: authStatus, account} = useAuth();
  const [status, setStatus] = useState<PremiumStatus>('signedOut');
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  const persistEntitlement = useCallback(
    async (purchase: Purchase): Promise<void> => {
      if (!account || purchase.productId !== PREMIUM_PRODUCT_ID) {
        return;
      }

      const verified = await verifyPremiumPurchase(purchase);
      if (!verified.active) {
        throw new Error('The store purchase could not be verified.');
      }

      if (USE_MOCK_BACKEND) {
        await setSetting(premiumStorageKey(account.id), '1');
      }
      setStatus('premium');
      setError(null);
    },
    [account],
  );

  useEffect(() => {
    if (authStatus !== 'signedIn' || !account) {
      setStatus('signedOut');
      setProduct(null);
      setError(null);
      return;
    }

    const accountId = account.id;
    let mounted = true;
    let connected = false;
    let purchaseSubscription: {remove: () => void} | null = null;
    let errorSubscription: {remove: () => void} | null = null;

    async function connect() {
      setStatus('loading');
      try {
        const [cached, backend] = await Promise.all([
          USE_MOCK_BACKEND
            ? getSetting(premiumStorageKey(accountId))
            : Promise.resolve(null),
          fetchPremiumEntitlement().catch(() => null),
        ]);
        if (mounted) {
          setStatus(
            resolvePremiumStatus({
              useMockBackend: USE_MOCK_BACKEND,
              cachedPremium: cached === '1',
              backendActive: backend?.active ?? null,
              isOfflineAdmin: accountId === OFFLINE_ADMIN_ACCOUNT_ID,
            }),
          );
        }

        connected = await initConnection();
        if (!connected || !mounted) {
          return;
        }

        purchaseSubscription = purchaseUpdatedListener(async purchase => {
          if (purchase.productId !== PREMIUM_PRODUCT_ID) {
            return;
          }
          try {
            await persistEntitlement(purchase);
            await finishTransaction({purchase, isConsumable: false});
          } catch (purchaseError) {
            if (mounted) {
              setError(friendlyStoreError(purchaseError));
            }
          }
        });
        errorSubscription = purchaseErrorListener(purchaseError => {
          if (mounted && purchaseError.code !== 'E_USER_CANCELLED') {
            setError(purchaseError.message);
          }
        });

        const products = await getProducts({skus: [PREMIUM_PRODUCT_ID]});
        if (mounted) {
          setProduct(
            products.find(item => item.productId === PREMIUM_PRODUCT_ID) ??
              null,
          );
        }
      } catch (connectionError) {
        if (mounted) {
          setStatus(current => (current === 'premium' ? current : 'free'));
          setError(friendlyStoreError(connectionError));
        }
      }
    }

    connect();

    return () => {
      mounted = false;
      purchaseSubscription?.remove();
      errorSubscription?.remove();
      if (connected) {
        endConnection().catch(() => undefined);
      }
    };
  }, [account, authStatus, persistEntitlement]);

  const purchase = useCallback(async () => {
    if (!account) {
      throw new Error('Create or sign in to an account first.');
    }
    setError(null);
    try {
      if (Platform.OS === 'android') {
        await requestPurchase({
          skus: [PREMIUM_PRODUCT_ID],
          obfuscatedAccountIdAndroid: account.id,
        });
      } else {
        await requestPurchase({
          sku: PREMIUM_PRODUCT_ID,
          andDangerouslyFinishTransactionAutomaticallyIOS: false,
        });
      }
    } catch (purchaseError) {
      const message = friendlyStoreError(purchaseError);
      if (!message.toLowerCase().includes('cancel')) {
        setError(message);
      }
    }
  }, [account]);

  const restore = useCallback(async () => {
    if (!account) {
      throw new Error('Create or sign in to an account first.');
    }
    setError(null);
    try {
      const purchases = await getAvailablePurchases({
        onlyIncludeActiveItems: true,
        automaticallyFinishRestoredTransactions: false,
      });
      if (!hasLifetimePurchase(purchases)) {
        setError(
          'No WorkoutPal Premium purchase was found for this store account.',
        );
        return;
      }
      const premiumPurchase = purchases.find(
        item => item.productId === PREMIUM_PRODUCT_ID,
      );
      if (premiumPurchase) {
        await persistEntitlement(premiumPurchase);
        await finishTransaction({
          purchase: premiumPurchase,
          isConsumable: false,
        });
      }
    } catch (restoreError) {
      setError(friendlyStoreError(restoreError));
    }
  }, [account, persistEntitlement]);

  const value = useMemo<PremiumContextValue>(
    () => ({
      status,
      isPremium: status === 'premium',
      localizedPrice: product?.localizedPrice ?? null,
      error,
      purchase,
      restore,
    }),
    [error, product, purchase, restore, status],
  );

  return (
    <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>
  );
}

export function usePremium(): PremiumContextValue {
  const value = useContext(PremiumContext);
  if (!value) {
    throw new Error('usePremium must be used within a PremiumProvider');
  }
  return value;
}
