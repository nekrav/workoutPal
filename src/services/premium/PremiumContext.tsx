import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  isCancelledPurchaseError,
  isPendingPurchase,
  premiumProductId,
  premiumStorageKey,
  resolvePremiumStatus,
} from './premiumRules';

type PremiumStatus = 'signedOut' | 'loading' | 'free' | 'premium';
export type PremiumStoreStatus =
  | 'disconnected'
  | 'connecting'
  | 'available'
  | 'unavailable';
export type PremiumOperation =
  | 'idle'
  | 'purchasing'
  | 'pending'
  | 'restoring'
  | 'verifying';

type PremiumContextValue = {
  status: PremiumStatus;
  isPremium: boolean;
  localizedPrice: string | null;
  storeStatus: PremiumStoreStatus;
  operation: PremiumOperation;
  error: string | null;
  purchase: () => Promise<void>;
  restore: () => Promise<void>;
  retryStore: () => void;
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
  const productId = premiumProductId(
    Platform.OS === 'ios' ? 'ios' : 'android',
  );
  const [status, setStatus] = useState<PremiumStatus>('signedOut');
  const [product, setProduct] = useState<Product | null>(null);
  const [storeStatus, setStoreStatus] =
    useState<PremiumStoreStatus>('disconnected');
  const [operation, setOperationState] = useState<PremiumOperation>('idle');
  const operationRef = useRef<PremiumOperation>('idle');
  const [storeAttempt, setStoreAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const setOperation = useCallback((next: PremiumOperation) => {
    operationRef.current = next;
    setOperationState(next);
  }, []);

  const persistEntitlement = useCallback(
    async (purchase: Purchase): Promise<void> => {
      if (!account || purchase.productId !== productId) {
        return;
      }

      const verified = await verifyPremiumPurchase(purchase);
      const expectedPlatform = Platform.OS === 'ios' ? 'ios' : 'android';
      if (
        !verified.active ||
        verified.productId !== productId ||
        verified.platform !== expectedPlatform
      ) {
        throw new Error('The store purchase could not be verified.');
      }

      if (USE_MOCK_BACKEND) {
        await setSetting(premiumStorageKey(account.id), '1');
      }
      setStatus('premium');
      setError(null);
    },
    [account, productId],
  );

  useEffect(() => {
    if (authStatus !== 'signedIn' || !account) {
      setStatus('signedOut');
      setProduct(null);
      setStoreStatus('disconnected');
      setOperation('idle');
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
      setStoreStatus('connecting');
      setProduct(null);
      setError(null);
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
        if (!mounted) {
          return;
        }
        if (!connected) {
          setStoreStatus('unavailable');
          setError('The store is unavailable right now. Please try again.');
          return;
        }

        purchaseSubscription = purchaseUpdatedListener(async purchase => {
          if (purchase.productId !== productId) {
            return;
          }
          if (isPendingPurchase(purchase)) {
            if (mounted) {
              setOperation('pending');
              setError(null);
            }
            return;
          }
          try {
            if (mounted) {
              setOperation('verifying');
              setError(null);
            }
            await persistEntitlement(purchase);
            await finishTransaction({purchase, isConsumable: false});
            if (mounted) {
              setOperation('idle');
            }
          } catch (purchaseError) {
            if (mounted) {
              setOperation('idle');
              setError(friendlyStoreError(purchaseError));
            }
          }
        });
        errorSubscription = purchaseErrorListener(purchaseError => {
          if (!mounted) {
            return;
          }
          if (purchaseError.code === 'E_DEFERRED_PAYMENT') {
            setOperation('pending');
            setError(null);
            return;
          }
          setOperation('idle');
          setError(
            isCancelledPurchaseError(purchaseError)
              ? null
              : purchaseError.message,
          );
        });

        const products = await getProducts({skus: [productId]});
        if (mounted) {
          const lifetimeProduct =
            products.find(item => item.productId === productId) ??
            null;
          setProduct(lifetimeProduct);
          setStoreStatus(lifetimeProduct ? 'available' : 'unavailable');
          if (!lifetimeProduct) {
            setError(
              'RepBreak Premium is not available from the store right now. Please try again.',
            );
          }
        }
      } catch (connectionError) {
        if (mounted) {
          setStatus(current => (current === 'premium' ? current : 'free'));
          setStoreStatus('unavailable');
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
  }, [
    account,
    authStatus,
    persistEntitlement,
    productId,
    setOperation,
    storeAttempt,
  ]);

  const purchase = useCallback(async () => {
    if (!account) {
      throw new Error('Create or sign in to an account first.');
    }
    if (operationRef.current !== 'idle') {
      return;
    }
    if (!product || storeStatus !== 'available') {
      setError('RepBreak Premium is not available from the store right now.');
      return;
    }
    setError(null);
    setOperation('purchasing');
    try {
      if (Platform.OS === 'android') {
        await requestPurchase({
          skus: [productId],
          obfuscatedAccountIdAndroid: account.id,
        });
      } else {
        await requestPurchase({
          sku: productId,
          andDangerouslyFinishTransactionAutomaticallyIOS: false,
        });
      }
    } catch (purchaseError) {
      setOperation('idle');
      setError(
        isCancelledPurchaseError(purchaseError)
          ? null
          : friendlyStoreError(purchaseError),
      );
    }
  }, [account, product, productId, setOperation, storeStatus]);

  const restore = useCallback(async () => {
    if (!account) {
      throw new Error('Create or sign in to an account first.');
    }
    if (operationRef.current !== 'idle') {
      return;
    }
    setError(null);
    setOperation('restoring');
    try {
      const purchases = await getAvailablePurchases({
        onlyIncludeActiveItems: true,
        automaticallyFinishRestoredTransactions: false,
      });
      if (!hasLifetimePurchase(purchases, productId)) {
        setError(
          'No RepBreak Premium purchase was found for this store account.',
        );
        setOperation('idle');
        return;
      }
      const premiumPurchase = purchases.find(
        item => item.productId === productId,
      );
      if (premiumPurchase) {
        setOperation('verifying');
        await persistEntitlement(premiumPurchase);
        await finishTransaction({
          purchase: premiumPurchase,
          isConsumable: false,
        });
      }
      setOperation('idle');
    } catch (restoreError) {
      setOperation('idle');
      setError(friendlyStoreError(restoreError));
    }
  }, [account, persistEntitlement, productId, setOperation]);

  const retryStore = useCallback(() => {
    if (operationRef.current !== 'idle') {
      return;
    }
    setStoreAttempt(attempt => attempt + 1);
  }, []);

  const value = useMemo<PremiumContextValue>(
    () => ({
      status,
      isPremium: status === 'premium',
      localizedPrice: product?.localizedPrice ?? null,
      storeStatus,
      operation,
      error,
      purchase,
      restore,
      retryStore,
    }),
    [
      error,
      operation,
      product,
      purchase,
      restore,
      retryStore,
      status,
      storeStatus,
    ],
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
