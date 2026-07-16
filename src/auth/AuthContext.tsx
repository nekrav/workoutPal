import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type {Account, SignInInput, SignUpInput} from '../models';
import {
  clearSessionToken,
  fetchProfile,
  loadSessionToken,
  saveSessionToken,
  signIn as apiSignIn,
  signUp as apiSignUp,
} from '../services/api/authApi';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

type AuthContextValue = {
  status: AuthStatus;
  account: Account | null;
  signUp: (input: SignUpInput) => Promise<void>;
  signIn: (input: SignInInput) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Holds the optional account session. Accounts are never required to use the
 * app; this simply tracks whether one is present so leaderboards (and future
 * sync) can light up when the user chooses to sign in.
 */
export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [account, setAccount] = useState<Account | null>(null);

  // Restore a saved session on launch. A stale/invalid token silently drops the
  // user to signed-out — never blocks app start.
  useEffect(() => {
    let isMounted = true;

    async function restore() {
      try {
        const token = await loadSessionToken();

        if (!token) {
          if (isMounted) {
            setStatus('signedOut');
          }
          return;
        }

        const restored = await fetchProfile(token);

        if (isMounted) {
          setAccount(restored);
          setStatus('signedIn');
        }
      } catch {
        await clearSessionToken().catch(() => undefined);
        if (isMounted) {
          setAccount(null);
          setStatus('signedOut');
        }
      }
    }

    restore();

    return () => {
      isMounted = false;
    };
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const session = await apiSignUp(input);
    await saveSessionToken(session.token);
    setAccount(session.account);
    setStatus('signedIn');
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const session = await apiSignIn(input);
    await saveSessionToken(session.token);
    setAccount(session.account);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    await clearSessionToken();
    setAccount(null);
    setStatus('signedOut');
  }, []);

  const value = useMemo(
    () => ({status, account, signUp, signIn, signOut}),
    [status, account, signUp, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return value;
}
