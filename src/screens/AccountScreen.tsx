import React, {useState} from 'react';
import {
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
import {useAuth} from '../auth/AuthContext';
import {AuthError} from '../services/api/authApi';
import {usePremium} from '../services/premium';
import {colors, radii, spacing, type} from '../theme';

type AccountScreenProps = {
  onClose: () => void;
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
 * account is never required to use WorkoutPal.
 */
export function AccountScreen({
  onClose,
  streak,
  totalScore,
}: AccountScreenProps): JSX.Element {
  const {status, account, signUp, signIn, signOut} = useAuth();
  const premium = usePremium();
  const [mode, setMode] = useState<Mode>('signUp');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const header = (
    <View style={styles.topBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close account"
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
        {premium.isPremium ? '🎉 WorkoutPal Premium' : '✨ Go Premium forever'}
      </Text>
      <Text style={styles.adFreeBody}>
        {premium.isPremium
          ? 'Ads are off and your account can create unlimited custom daily workouts.'
          : status === 'signedIn'
          ? `One lifetime purchase${
              premium.localizedPrice ? ` · ${premium.localizedPrice}` : ''
            }. Remove ads and create more than two custom daily workouts.`
          : 'Create an account, then make one lifetime purchase to remove ads and unlock unlimited custom daily workouts.'}
      </Text>
      {status === 'signedIn' && !premium.isPremium ? (
        <>
          <Button
            label={
              premium.status === 'loading'
                ? 'Connecting to store…'
                : `Unlock forever${
                    premium.localizedPrice ? ` · ${premium.localizedPrice}` : ''
                  }`
            }
            variant="gold"
            accessibilityLabel="Buy WorkoutPal Premium lifetime"
            disabled={premium.status === 'loading'}
            onPress={premium.purchase}
            style={styles.adFreeButton}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Restore premium purchase"
            onPress={premium.restore}
            style={styles.restoreButton}>
            <Text style={styles.restoreText}>Restore purchase</Text>
          </Pressable>
        </>
      ) : null}
      {premium.error ? (
        <Text style={styles.errorText}>{premium.error}</Text>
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

          {premiumCard}

          <View style={styles.leaderboardCard}>
            <Text style={styles.leaderboardTitle}>🏆 Leaderboards</Text>
            <Text style={styles.leaderboardBody}>
              You&apos;re on the board. Every minute you move earns 10 points
              and lifts your rank — check the Ranks tab to see your standing.
            </Text>
          </View>

          <Button
            label="Sign out"
            accessibilityLabel="Sign out"
            variant="secondary"
            disabled={submitting}
            onPress={handleSignOut}
          />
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
            Optional — WorkoutPal works great without one. An account saves your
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

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue without an account"
            onPress={onClose}
            style={styles.skipButton}>
            <Text style={styles.skipText}>Continue without an account</Text>
          </Pressable>

          {premiumCard}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: colors.white,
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
    color: colors.white,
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
  leaderboardCard: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
    borderRadius: radii.lg,
    borderWidth: 2,
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    padding: spacing.lg,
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
