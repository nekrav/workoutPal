import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {AppState} from 'react-native';

import type {Account, SignInInput, SignUpInput} from '../models';
import {
  AuthError,
  clearSessionToken,
  deleteAccount as apiDeleteAccount,
  fetchProfile,
  loadSessionToken,
  resendVerificationEmail,
  saveSessionToken,
  signIn as apiSignIn,
  signUp as apiSignUp,
  type ResendVerificationResult,
} from '../services/api/authApi';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

type AuthContextValue = {
  status: AuthStatus;
  account: Account | null;
  signUp: (input: SignUpInput) => Promise<void>;
  signIn: (input: SignInInput) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  /**
   * Re-reads the profile from the server — used after the user opens the
   * verification link so `account.emailVerified` catches up. Resolves with
   * the fresh account; an expired session signs the user out and rethrows.
   */
  refreshAccount: () => Promise<Account>;
  /** Asks the server to send a new verification link to the signed-in email. */
  resendVerification: () => Promise<ResendVerificationResult>;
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
  const deletedSession = useRef<string | null>(null);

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

  const deleteAccount = useCallback(async () => {
    const token = await loadSessionToken();
    if (!token) {
      throw new AuthError('session-expired', 'Please sign in again.');
    }
    await apiDeleteAccount(token);
    // A profile request that was already in flight must not restore this user.
    deletedSession.current = token;
    await clearSessionToken().catch(() => undefined);
    setAccount(null);
    setStatus('signedOut');
  }, []);

  const refreshAccount = useCallback(async (): Promise<Account> => {
    const token = await loadSessionToken();
    if (!token) {
      throw new AuthError('session-expired', 'Please sign in again.');
    }

    try {
      const refreshed = await fetchProfile(token);
      if (deletedSession.current === token) {
        throw new AuthError('session-expired', 'Please sign in again.');
      }
      setAccount(refreshed);
      setStatus('signedIn');
      return refreshed;
    } catch (error) {
      // Only a rejected token ends the session. A network blip keeps the
      // account we already have; the caller decides how to phrase it.
      if (
        deletedSession.current !== token &&
        error instanceof AuthError &&
        error.code === 'session-expired'
      ) {
        await clearSessionToken().catch(() => undefined);
        setAccount(null);
        setStatus('signedOut');
      }
      throw error;
    }
  }, []);

  const resendVerification = useCallback(async () => {
    const token = await loadSessionToken();
    if (!token) {
      throw new AuthError('session-expired', 'Please sign in again.');
    }
    return resendVerificationEmail(token);
  }, []);

  // While the account is unverified, re-check whenever the app returns to the
  // foreground: the user has usually just tapped the link in their mail app,
  // and this clears the "confirm your email" prompts without a manual refresh.
  useEffect(() => {
    if (status !== 'signedIn' || !account || account.emailVerified) {
      return undefined;
    }

    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshAccount().catch(() => undefined);
      }
    });

    return () => subscription.remove();
  }, [status, account, refreshAccount]);

  const value = useMemo(
    () => ({
      status,
      account,
      signUp,
      signIn,
      signOut,
      refreshAccount,
      resendVerification,
      deleteAccount,
    }),
    [
      status,
      account,
      signUp,
      signIn,
      signOut,
      refreshAccount,
      resendVerification,
      deleteAccount,
    ],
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
