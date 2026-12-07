import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {Button} from '../components/Button';
import {
  fetchLeaderboard,
  fetchBlockedLeaderboardPlayers,
  moderateLeaderboardPlayer,
  type BlockedLeaderboardPlayer,
  type Leaderboard,
  type LeaderboardEntry,
  type LeaderboardScope,
} from '../services/api/leaderboardApi';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';

type LeaderboardScreenProps = {
  signedIn: boolean;
  /** Only verified accounts rank; unverified ones see a "confirm" gate. */
  emailVerified: boolean;
  accountName: string | null;
  weekScore: number;
  totalScore: number;
  onOpenAccount: () => void;
};

const medals = ['🥇', '🥈', '🥉'];

function rankBadge(rank: number): string {
  return medals[rank - 1] ?? `#${rank}`;
}

function EntryRow({
  entry,
  onActions,
}: {
  entry: LeaderboardEntry;
  onActions?: (id: string, name: string) => void;
}): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const playerId = entry.playerId;
  return (
    <View
      style={[styles.row, entry.isCurrentUser && styles.rowCurrent]}
      accessibilityLabel={`Rank ${entry.rank}, ${entry.name}, ${entry.score} points`}>
      <Text style={[styles.rank, entry.rank <= 3 && styles.rankMedal]}>
        {rankBadge(entry.rank)}
      </Text>
      <Text
        style={[styles.name, entry.isCurrentUser && styles.nameCurrent]}
        numberOfLines={1}>
        {entry.name}
        {entry.isCurrentUser ? '  (you)' : ''}
      </Text>
      <Text style={styles.score}>{entry.score.toLocaleString()}</Text>
      {onActions && playerId && !entry.isCurrentUser ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Report or block ${entry.name}`}
          onPress={() => onActions(playerId, entry.name)}
          style={styles.playerActions}>
          <Text style={styles.actionText}>•••</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Leaderboards rank players by points (10 per minute of exercise). Signed out,
 * the board is a preview with a join CTA — an account is required to compete.
 * Signed in but unverified, the server leaves the caller off the board
 * (`currentUserEntry` is null) and the screen explains how to fix that.
 */
export function LeaderboardScreen({
  signedIn,
  emailVerified,
  accountName,
  weekScore,
  totalScore,
  onOpenAccount,
}: LeaderboardScreenProps): JSX.Element {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [scope, setScope] = useState<LeaderboardScope>('week');
  const [board, setBoard] = useState<Leaderboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<BlockedLeaderboardPlayer[] | null>(
    null,
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchLeaderboard({
        scope,
        // Mirrors the server rule: an unverified account is a spectator.
        isSignedIn: signedIn && emailVerified,
        userName: accountName,
        userScore: scope === 'week' ? weekScore : totalScore,
      });
      setBoard(result);
    } catch {
      setError('Could not load the leaderboard.');
    } finally {
      setLoading(false);
    }
  }, [scope, signedIn, emailVerified, accountName, weekScore, totalScore]);

  useEffect(() => {
    load();
  }, [load]);

  async function showBlocked() {
    try {
      setBlocked(await fetchBlockedLeaderboardPlayers());
    } catch (failure) {
      Alert.alert(
        'Blocked players',
        failure instanceof Error ? failure.message : 'Please try again.',
      );
    }
  }

  async function moderate(
    playerId: string,
    action: 'report' | 'block' | 'unblock',
  ) {
    try {
      await moderateLeaderboardPlayer(playerId, action);
      if (action === 'report') {
        Alert.alert('Report sent', 'Thanks. We’ll review this display name.');
      } else {
        if (action === 'block') {
          setBoard(previous => {
            if (!previous) {
              return previous;
            }
            return {
              ...previous,
              entries: previous.entries.filter(
                entry => entry.playerId !== playerId,
              ),
            };
          });
        }
        if (blocked !== null) {
          await showBlocked();
        }
        await load();
      }
    } catch (failure) {
      Alert.alert(
        'Could not complete action',
        failure instanceof Error ? failure.message : 'Please try again.',
      );
    }
  }

  function showActions(playerId: string, name: string) {
    Alert.alert(name, 'Manage what you see on the leaderboard.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Report name',
        onPress: () =>
          Alert.alert(
            'Report display name?',
            'Send this name to RepBreak for review?',
            [
              {text: 'Cancel', style: 'cancel'},
              {
                text: 'Send report',
                onPress: () => moderate(playerId, 'report'),
              },
            ],
          ),
      },
      {
        text: 'Block player',
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            'Block this player?',
            'They will no longer appear on your leaderboard. You can undo this under Blocked players.',
            [
              {text: 'Cancel', style: 'cancel'},
              {
                text: 'Block player',
                style: 'destructive',
                onPress: () => moderate(playerId, 'block'),
              },
            ],
          ),
      },
    ]);
  }

  const userEntry = board?.currentUserEntry ?? null;
  const inTopList =
    userEntry != null &&
    (board?.entries.some(entry => entry.isCurrentUser) ?? false);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Leaderboards</Text>
      <Text style={styles.subtitle}>
        Earn 10 points for every minute you move. Climb the ranks. 🏆
      </Text>

      <View style={styles.segment}>
        {(['week', 'allTime'] as LeaderboardScope[]).map(option => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={
              option === 'week'
                ? 'This week leaderboard'
                : 'All time leaderboard'
            }
            accessibilityState={{selected: scope === option}}
            onPress={() => setScope(option)}
            style={[
              styles.segmentButton,
              scope === option && styles.segmentButtonActive,
            ]}>
            <Text
              style={[
                styles.segmentText,
                scope === option && styles.segmentTextActive,
              ]}>
              {option === 'week' ? 'This week' : 'All time'}
            </Text>
          </Pressable>
        ))}
      </View>

      {signedIn && userEntry ? (
        <View style={styles.myRankCard}>
          <Text style={styles.myRankLabel}>Your rank</Text>
          <Text style={styles.myRankValue}>
            {rankBadge(userEntry.rank)}{' '}
            <Text style={styles.myRankOf}>of {board?.totalPlayers}</Text>
          </Text>
          <Text style={styles.myRankScore}>
            {userEntry.score.toLocaleString()} pts
          </Text>
        </View>
      ) : null}

      {!signedIn ? (
        <View style={styles.gateCard}>
          <Text style={styles.gateTitle}>Sign in to compete</Text>
          <Text style={styles.gateText}>
            You&apos;re already earning points — create a free account to claim
            your spot and see where you rank.
          </Text>
          <Button
            label="Sign in or sign up"
            accessibilityLabel="Sign in to compete"
            onPress={onOpenAccount}
          />
        </View>
      ) : null}

      {signedIn && !emailVerified ? (
        <View style={styles.gateCard}>
          <Text style={styles.gateTitle}>Confirm your email to compete</Text>
          <Text style={styles.gateText}>
            Your points are counting. Open the link we emailed you and
            you&apos;ll appear on the board as{' '}
            {accountName?.trim() || 'yourself'}. Need a new link? It&apos;s
            under Account.
          </Text>
          <Button
            label="Open account"
            accessibilityLabel="Open account to confirm email"
            onPress={onOpenAccount}
          />
        </View>
      ) : null}

      {error ? (
        <View style={styles.gateCard}>
          <Text accessibilityRole="alert" style={styles.gateText}>
            {error}
          </Text>
          <Button label="Retry" onPress={load} />
        </View>
      ) : null}
      {loading ? (
        <ActivityIndicator
          accessibilityLabel="Loading leaderboard"
          color={colors.primary}
          style={styles.loader}
        />
      ) : (
        <View style={styles.list}>
          {board?.entries.map(entry => (
            <EntryRow
              key={entry.playerId ?? `${entry.rank}-${entry.name}`}
              entry={entry}
              onActions={
                signedIn && board.canModerate ? showActions : undefined
              }
            />
          ))}

          {/* User ranks below the visible top slice — show them pinned. */}
          {signedIn && userEntry && !inTopList ? (
            <>
              <Text style={styles.ellipsis}>⋯</Text>
              <EntryRow entry={userEntry} />
            </>
          ) : null}
        </View>
      )}
      {signedIn && board?.canModerate ? (
        <View style={styles.gateCard}>
          <Button
            label={
              blocked === null ? 'Blocked players' : 'Hide blocked players'
            }
            variant="secondary"
            onPress={() =>
              blocked === null ? showBlocked() : setBlocked(null)
            }
          />
          {blocked?.length === 0 ? (
            <Text style={styles.gateText}>No blocked players.</Text>
          ) : null}
          {blocked?.map(player => (
            <Button
              key={player.playerId}
              label={`Unblock ${player.name}`}
              variant="secondary"
              onPress={() => moderate(player.playerId, 'unblock')}
            />
          ))}
        </View>
      ) : null}
      <Text style={styles.gateText}>
        Leaderboard safety: solutions@siteclinch.com
      </Text>
      <Pressable
        accessibilityRole="link"
        onPress={() =>
          Linking.openURL('mailto:solutions@siteclinch.com').catch(() =>
            Alert.alert('Contact RepBreak', 'Email solutions@siteclinch.com.'),
          )
        }
        style={styles.playerActions}>
        <Text style={styles.actionText}>Contact support</Text>
      </Pressable>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    playerActions: {
      minHeight: 44,
      minWidth: 44,
      justifyContent: 'center',
      alignItems: 'center',
    },
    actionText: {fontWeight: '800', color: colors.blueEdge},
    content: {
      paddingBottom: 120,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
    },
    title: {
      ...type.hero,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    subtitle: {
      ...type.body,
      color: colors.textSecondary,
      marginBottom: spacing.lg,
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
    myRankCard: {
      alignItems: 'center',
      backgroundColor: colors.primary,
      borderRadius: radii.lg,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    myRankLabel: {
      color: 'rgba(255,255,255,0.9)',
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    myRankValue: {
      color: colors.onAccent,
      fontSize: 34,
      fontWeight: '900',
      marginTop: 2,
    },
    myRankOf: {
      fontSize: 18,
      fontWeight: '700',
    },
    myRankScore: {
      color: colors.onAccent,
      fontSize: 15,
      fontWeight: '700',
      marginTop: 2,
    },
    gateCard: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
      borderRadius: radii.lg,
      borderWidth: 2,
      gap: spacing.md,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    gateTitle: {
      ...type.heading,
      color: colors.blueEdge,
    },
    gateText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '500',
      lineHeight: 21,
    },
    loader: {
      marginTop: spacing.xl,
    },
    list: {
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      overflow: 'hidden',
    },
    row: {
      alignItems: 'center',
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
    },
    rowCurrent: {
      backgroundColor: colors.primarySoft,
    },
    rank: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '800',
      minWidth: 34,
    },
    rankMedal: {
      fontSize: 20,
    },
    name: {
      color: colors.text,
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
    },
    nameCurrent: {
      color: colors.primaryEdge,
      fontWeight: '900',
    },
    score: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '800',
    },
    ellipsis: {
      color: colors.textMuted,
      fontSize: 18,
      fontWeight: '900',
      paddingVertical: spacing.xs,
      textAlign: 'center',
    },
  });
