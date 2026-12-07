import React, {useRef, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {Button} from '../components/Button';
import {AppearanceSettings} from '../components/AppearanceSettings';
import {VideoShareCard} from '../components/VideoShareCard';
import {useAuth} from '../auth/AuthContext';
import {AuthError, isOfflineAdminAccountId} from '../services/api/authApi';
import {usePremium} from '../services/premium';
import {
  getAdDiagnostics,
  isPrivacyOptionsRequired,
  showAdPrivacyOptions,
} from '../services/ads';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';

type AccountScreenProps = {
  canRestartWalkthrough: boolean;
  onClose: () => void;
  onRestartWalkthrough: () => void;
  streak: number;
  totalScore: number;
};

type Mode = 'signIn' | 'signUp';

function initials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map(part => part[0] ?? '');
  return letters.join('').toUpperCase() || '?';
}

function memberSince(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString(undefined, {month: 'long', year: 'numeric'});
}

/**
 * The optional account hub. Signed out, it sells the leaderboard and takes a
 * sign up / sign in — but every path includes a "not now" escape, because an
 * account is never required to use RepBreak.
 */
export function AccountScreen({
  canRestartWalkthrough,
  onClose,
  onRestartWalkthrough,
  streak,
  totalScore,
}: AccountScreenProps): JSX.Element {
  const {colors, mode: appearanceMode} = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    status,
    account,
    signUp,
    signIn,
    signOut,
    deleteAccount,
    resendVerification,
    refreshAccount,
  } = useAuth();
  const premium = usePremium();
  const [mode, setMode] = useState<Mode>('signUp');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const deleting = useRef(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(
    null,
  );
  const premiumBusy = premium.operation !== 'idle';
  const premiumButtonLabel = (() => {
    switch (premium.operation) {
      case 'purchasing':
        return 'Waiting for store…';
      case 'pending':
        return 'Purchase pending';
      case 'restoring':
        return 'Restoring purchase…';
      case 'verifying':
        return 'Verifying purchase…';
      default:
        return premium.storeStatus === 'connecting'
          ? 'Connecting to store…'
          : `Unlock forever${
              premium.localizedPrice ? ` · ${premium.localizedPrice}` : ''
            }`;
    }
  })();

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      if (mode === 'signUp') {
        await signUp({displayName, email, password});
      } else {
        await signIn({email, password});
      }
      setDisplayName('');
      setEmail('');
      setPassword('');
    } catch (submitError) {
      setError(
        submitError instanceof AuthError
          ? submitError.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setSubmitting(true);
    try {
      await signOut();
    } finally {
      setSubmitting(false);
    }
  }

  function confirmAccountDeletion() {
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your RepBreak account and synced data. Workout data saved on this device stays here. This cannot be undone.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            if (deleting.current) {
              return;
            }
            deleting.current = true;
            setDeleteBusy(true);
            setDeleteError(null);
            try {
              await deleteAccount();
            } catch (deleteFailure) {
              setDeleteError(
                deleteFailure instanceof AuthError
                  ? deleteFailure.message
                  : 'Could not confirm account deletion. Please try again.',
              );
            } finally {
              deleting.current = false;
              setDeleteBusy(false);
            }
          },
        },
      ],
    );
  }

  async function handleResendVerification() {
    setVerificationBusy(true);
    setVerificationNotice(null);
    try {
      const {email: sentTo} = await resendVerification();
      setVerificationNotice(
        `Sent! Check ${sentTo} — and the spam folder — for the new link.`,
      );
    } catch (resendError) {
      if (
        resendError instanceof AuthError &&
        resendError.code === 'already-verified'
      ) {
        // The server already knows; pull the fresh flag so the prompt clears.
        await refreshAccount().catch(() => undefined);
        setVerificationNotice('Your email is already confirmed.');
      } else {
        setVerificationNotice(
          resendError instanceof AuthError
            ? resendError.message
            : 'Could not send the email. Please try again.',
        );
      }
    } finally {
      setVerificationBusy(false);
    }
  }

  async function handleRefreshVerification() {
    setVerificationBusy(true);
    setVerificationNotice(null);
    try {
      const refreshed = await refreshAccount();
      if (!refreshed.emailVerified) {
        setVerificationNotice(
          'Not confirmed yet. Open the link in the email, then tap refresh.',
        );
      }
    } catch (refreshError) {
      setVerificationNotice(
        refreshError instanceof AuthError
          ? refreshError.message
          : 'Could not check right now. Please try again.',
      );
    } finally {
      setVerificationBusy(false);
    }
  }

  const header = (
    <View style={styles.topBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close account"
        disabled={deleteBusy}
        hitSlop={12}
        onPress={onClose}
        style={styles.backButton}>
        <Text style={styles.backButtonText}>← Done</Text>
      </Pressable>
    </View>
  );

  const premiumCard = (
    <View style={styles.adFreeCard}>
      <Text style={styles.adFreeTitle}>
        {premium.isPremium ? '🎉 RepBreak Premium' : '✨ Go Premium forever'}
      </Text>
      <Text style={styles.adFreeBody}>
        {premium.isPremium
          ? 'Ads are off on your account.'
          : status === 'signedIn'
          ? `One lifetime purchase${
              premium.localizedPrice ? ` · ${premium.localizedPrice}` : ''
            }. Remove ads from RepBreak.`
          : 'Create an account, then make one lifetime purchase to remove ads from RepBreak.'}
      </Text>
      {!premium.isPremium ? (
        <View style={styles.benefitList}>
          <Text style={styles.benefitText}>✓ No advertising</Text>

          <Text style={styles.benefitText}>✓ Pay once — no subscription</Text>
        </View>
      ) : null}
      {status === 'signedIn' && !premium.isPremium ? (
        <>
          <Button
            label={premiumButtonLabel}
            variant="gold"
            accessibilityLabel="Buy RepBreak Premium lifetime"
            disabled={
              premiumBusy ||
              premium.storeStatus !== 'available' ||
              !premium.localizedPrice
            }
            onPress={premium.purchase}
            style={styles.adFreeButton}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Restore premium purchase"
            accessibilityState={{disabled: premiumBusy}}
            disabled={premiumBusy}
            onPress={premium.restore}
            style={styles.restoreButton}>
            <Text
              style={[
                styles.restoreText,
                premiumBusy && styles.disabledLinkText,
              ]}>
              {premium.operation === 'restoring'
                ? 'Restoring…'
                : 'Restore purchase'}
            </Text>
          </Pressable>
          {premium.storeStatus === 'unavailable' && !premiumBusy ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading premium from the store"
              onPress={premium.retryStore}
              style={styles.restoreButton}>
              <Text style={styles.restoreText}>Try store again</Text>
            </Pressable>
          ) : null}
          {premium.operation === 'pending' ? (
            <Text accessibilityLiveRegion="polite" style={styles.pendingText}>
              Your store purchase is awaiting approval. Premium will unlock
              after the store confirms it.
            </Text>
          ) : null}
        </>
      ) : null}
      {premium.error ? (
        <Text accessibilityLiveRegion="polite" style={styles.errorText}>
          {premium.error}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Advertising diagnostics"
        onPress={() =>
          Alert.alert(
            'Advertising diagnostics',
            JSON.stringify(getAdDiagnostics(), null, 2),
          )
        }
        style={styles.restoreButton}>
        <Text style={styles.restoreText}>Advertising diagnostics</Text>
      </Pressable>
      {!premium.isPremium && isPrivacyOptionsRequired() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Manage advertising privacy choices"
          onPress={() => {
            showAdPrivacyOptions();
          }}
          style={styles.restoreButton}>
          <Text style={styles.restoreText}>Manage ad privacy choices</Text>
        </Pressable>
      ) : null}
    </View>
  );

  if (status === 'signedIn' && account) {
    return (
      <View style={styles.container}>
        {header}
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {initials(account.displayName)}
            </Text>
          </View>
          <Text style={styles.profileName}>{account.displayName}</Text>
          <Text style={styles.profileEmail}>{account.email}</Text>
          {memberSince(account.createdAt) ? (
            <Text style={styles.profileMeta}>
              Member since {memberSince(account.createdAt)}
            </Text>
          ) : null}

          {!account.emailVerified ? (
            <View style={styles.verifyCard}>
              <Text style={styles.verifyTitle}>📬 Confirm your email</Text>
              <Text style={styles.verifyBody}>
                We sent a link to {account.email}. Your account already works —
                confirming it puts you on the leaderboards.
              </Text>
              {verificationNotice ? (
                <Text
                  accessibilityLiveRegion="polite"
                  style={styles.verifyNotice}>
                  {verificationNotice}
                </Text>
              ) : null}
              <Button
                label={
                  verificationBusy
                    ? 'Please wait…'
                    : 'Resend verification email'
                }
                accessibilityLabel="Resend verification email"
                variant="blue"
                disabled={verificationBusy}
                onPress={handleResendVerification}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="I have confirmed my email, refresh"
                accessibilityState={{disabled: verificationBusy}}
                disabled={verificationBusy}
                onPress={handleRefreshVerification}
                style={styles.restoreButton}>
                <Text style={styles.verifyLinkText}>
                  I&apos;ve confirmed it — refresh
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.statRow}>
            <View style={[styles.statCard, styles.statCardRed]}>
              <Text style={styles.statValue}>🔥 {streak}</Text>
              <Text style={styles.statLabel}>Day streak</Text>
            </View>
            <View style={[styles.statCard, styles.statCardGold]}>
              <Text style={styles.statValue}>
                🏆 {totalScore.toLocaleString()}
              </Text>
              <Text style={styles.statLabel}>Points</Text>
            </View>
          </View>

          <AppearanceSettings />
          {premiumCard}

          <VideoShareCard />

          <View
            style={[
              styles.leaderboardCard,
              canRestartWalkthrough && styles.cardBeforeAdmin,
            ]}>
            <Text style={styles.leaderboardTitle}>🏆 Leaderboards</Text>
            <Text style={styles.leaderboardBody}>
              {account.emailVerified
                ? "You're on the board. Every minute you move earns 10 points and lifts your rank — check the Ranks tab to see your standing."
                : 'Your points are counting — every minute you move earns 10. Confirm your email above and you appear on the board right away.'}
            </Text>
          </View>

          {canRestartWalkthrough ? (
            <View style={styles.adminCard}>
              <Text style={styles.adminEyebrow}>LOCAL ADMIN</Text>
              <Text style={styles.adminTitle}>Walkthrough tutorial</Text>
              <Text style={styles.adminBody}>
                Review every RepBreak feature from the beginning, including
                workouts, plans, reminders, progress, and rankings.
              </Text>
              <Button
                accessibilityLabel="Start walkthrough tutorial"
                label="Start walkthrough tutorial"
                onPress={onRestartWalkthrough}
                variant="blue"
              />
            </View>
          ) : null}

          <Button
            label="Sign out"
            accessibilityLabel="Sign out"
            variant="secondary"
            disabled={submitting || deleteBusy}
            onPress={handleSignOut}
          />
          {!isOfflineAdminAccountId(account.id) ? (
            <View style={styles.deleteAccountSection}>
              {deleteError ? (
                <Text
                  accessibilityRole="alert"
                  style={styles.deleteAccountError}>
                  {deleteError}
                </Text>
              ) : null}
              <Button
                label={deleteBusy ? 'Deleting account…' : 'Delete account'}
                accessibilityLabel="Delete account"
                variant="danger"
                disabled={submitting || deleteBusy}
                onPress={confirmAccountDeletion}
              />
            </View>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {header}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>
            {mode === 'signUp' ? 'Create your account' : 'Welcome back'}
          </Text>
          <Text style={styles.subtitle}>
            Optional — RepBreak works great without one. An account saves your
            progress and lets you compete on the leaderboards. 🏆
          </Text>

          <View style={styles.segment}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch to sign up"
              accessibilityState={{selected: mode === 'signUp'}}
              onPress={() => {
                setMode('signUp');
                setError(null);
              }}
              style={[
                styles.segmentButton,
                mode === 'signUp' && styles.segmentButtonActive,
              ]}>
              <Text
                style={[
                  styles.segmentText,
                  mode === 'signUp' && styles.segmentTextActive,
                ]}>
                Sign up
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch to log in"
              accessibilityState={{selected: mode === 'signIn'}}
              onPress={() => {
                setMode('signIn');
                setError(null);
              }}
              style={[
                styles.segmentButton,
                mode === 'signIn' && styles.segmentButtonActive,
              ]}>
              <Text
                style={[
                  styles.segmentText,
                  mode === 'signIn' && styles.segmentTextActive,
                ]}>
                Log in
              </Text>
            </Pressable>
          </View>

          {mode === 'signUp' ? (
            <>
              <Text style={styles.inputLabel}>Display name</Text>
              <TextInput
                keyboardAppearance={appearanceMode}
                accessibilityLabel="Display name input"
                autoCapitalize="words"
                onChangeText={setDisplayName}
                placeholder="Alex Rivera"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                value={displayName}
              />
            </>
          ) : null}

          <Text style={styles.inputLabel}>Email</Text>
          <TextInput
            keyboardAppearance={appearanceMode}
            accessibilityLabel="Email input"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={email}
          />

          <Text style={styles.inputLabel}>Password</Text>
          <TextInput
            keyboardAppearance={appearanceMode}
            accessibilityLabel="Password input"
            autoCapitalize="none"
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            style={styles.input}
            value={password}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Button
            label={
              submitting
                ? 'Please wait…'
                : mode === 'signUp'
                ? 'Create account'
                : 'Log in'
            }
            accessibilityLabel={
              mode === 'signUp' ? 'Submit sign up' : 'Submit log in'
            }
            disabled={submitting}
            onPress={handleSubmit}
            style={styles.submitButton}
          />

          {mode === 'signUp' ? (
            <Text style={styles.hintText}>
              We&apos;ll email you a link to confirm your address. You can start
              right away — confirming only unlocks the leaderboards.
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue without an account"
            onPress={onClose}
            style={styles.skipButton}>
            <Text style={styles.skipText}>Continue without an account</Text>
          </Pressable>

          <AppearanceSettings />
          {premiumCard}
          <VideoShareCard />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.background,
      flex: 1,
    },
    flex: {
      flex: 1,
    },
    topBar: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    backButton: {
      alignSelf: 'flex-start',
      padding: spacing.xs,
    },
    backButtonText: {
      color: colors.blue,
      fontSize: 16,
      fontWeight: '800',
    },
    content: {
      paddingBottom: spacing.xxl,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
    },
    deleteAccountSection: {
      marginTop: spacing.md,
    },
    deleteAccountError: {
      ...type.body,
      color: colors.redEdge,
      marginBottom: spacing.sm,
    },
    title: {
      ...type.hero,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    subtitle: {
      ...type.body,
      color: colors.textSecondary,
      marginBottom: spacing.xl,
    },
    segment: {
      backgroundColor: colors.backgroundAlt,
      borderRadius: radii.pill,
      flexDirection: 'row',
      marginBottom: spacing.lg,
      padding: 4,
    },
    segmentButton: {
      alignItems: 'center',
      borderRadius: radii.pill,
      flex: 1,
      paddingVertical: 10,
    },
    segmentButtonActive: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 2,
    },
    segmentText: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '800',
    },
    segmentTextActive: {
      color: colors.text,
    },
    inputLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.4,
      marginBottom: spacing.xs,
      marginTop: spacing.md,
      textTransform: 'uppercase',
    },
    input: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: 2,
      color: colors.text,
      fontSize: 16,
      fontWeight: '600',
      paddingHorizontal: spacing.md,
      paddingVertical: 12,
    },
    errorText: {
      color: colors.redEdge,
      fontSize: 14,
      fontWeight: '700',
      marginTop: spacing.md,
    },
    submitButton: {
      marginTop: spacing.xl,
    },
    hintText: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 19,
      marginTop: spacing.md,
      textAlign: 'center',
    },
    verifyCard: {
      backgroundColor: colors.purpleSoft,
      borderColor: colors.purple,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginTop: spacing.xl,
      padding: spacing.lg,
    },
    verifyTitle: {
      ...type.heading,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    verifyBody: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '500',
      lineHeight: 21,
      marginBottom: spacing.md,
    },
    verifyNotice: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 19,
      marginBottom: spacing.md,
    },
    verifyLinkText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '800',
      textDecorationLine: 'underline',
    },
    skipButton: {
      alignSelf: 'center',
      marginTop: spacing.lg,
      padding: spacing.sm,
    },
    skipText: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '700',
    },
    avatar: {
      alignItems: 'center',
      alignSelf: 'center',
      backgroundColor: colors.primary,
      borderColor: colors.primaryEdge,
      borderRadius: 999,
      borderWidth: 4,
      height: 96,
      justifyContent: 'center',
      marginBottom: spacing.md,
      marginTop: spacing.md,
      width: 96,
    },
    avatarText: {
      color: colors.onAccent,
      fontSize: 34,
      fontWeight: '900',
    },
    profileName: {
      ...type.title,
      color: colors.text,
      textAlign: 'center',
    },
    profileEmail: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '600',
      marginTop: spacing.xs,
      textAlign: 'center',
    },
    profileMeta: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '600',
      marginTop: spacing.xs,
      textAlign: 'center',
    },
    statRow: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.xl,
    },
    statCard: {
      alignItems: 'center',
      borderRadius: radii.lg,
      borderWidth: 2,
      flex: 1,
      padding: spacing.lg,
    },
    statCardRed: {
      backgroundColor: colors.redSoft,
      borderColor: colors.red,
    },
    statCardGold: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
    },
    statValue: {
      color: colors.text,
      fontSize: 24,
      fontWeight: '900',
    },
    statLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.4,
      marginTop: 2,
      textTransform: 'uppercase',
    },
    adFreeCard: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginTop: spacing.xl,
      padding: spacing.lg,
    },
    adFreeTitle: {
      ...type.heading,
      color: colors.goldEdge,
      marginBottom: spacing.xs,
    },
    adFreeBody: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '500',
      lineHeight: 21,
      marginBottom: spacing.md,
    },
    benefitList: {
      gap: spacing.xs,
      marginBottom: spacing.md,
    },
    benefitText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    adFreeButton: {
      marginTop: spacing.xs,
    },
    restoreButton: {
      alignSelf: 'center',
      marginTop: spacing.md,
      padding: spacing.xs,
    },
    restoreText: {
      color: colors.goldEdge,
      fontSize: 14,
      fontWeight: '800',
      textDecorationLine: 'underline',
    },
    disabledLinkText: {
      color: colors.disabledText,
    },
    pendingText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 19,
      marginTop: spacing.sm,
      textAlign: 'center',
    },
    leaderboardCard: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginTop: spacing.xl,
      marginBottom: spacing.xl,
      padding: spacing.lg,
    },
    cardBeforeAdmin: {
      marginBottom: spacing.md,
    },
    adminCard: {
      backgroundColor: colors.purpleSoft,
      borderColor: colors.purple,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginBottom: spacing.xl,
      padding: spacing.lg,
    },
    adminEyebrow: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 0.8,
      marginBottom: spacing.xs,
    },
    adminTitle: {
      ...type.heading,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    adminBody: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '500',
      lineHeight: 21,
      marginBottom: spacing.md,
    },
    leaderboardTitle: {
      ...type.heading,
      color: colors.blueEdge,
      marginBottom: spacing.xs,
    },
    leaderboardBody: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '500',
      lineHeight: 21,
    },
  });
