import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {Button} from '../components/Button';
import {
  fetchLeaderboard,
  type Leaderboard,
  type LeaderboardEntry,
  type LeaderboardScope,
} from '../services/api/leaderboardApi';
import {colors, radii, spacing, type} from '../theme';

type LeaderboardScreenProps = {
  signedIn: boolean;
  accountName: string | null;
  weekScore: number;
  totalScore: number;
  onOpenAccount: () => void;
};

const medals = ['🥇', '🥈', '🥉'];

function rankBadge(rank: number): string {
  return medals[rank - 1] ?? `#${rank}`;
}

function EntryRow({entry}: {entry: LeaderboardEntry}): JSX.Element {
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
    </View>
  );
}

/**
 * Leaderboards rank players by points (10 per minute of exercise). Signed out,
 * the board is a preview with a join CTA — an account is required to compete.
 */
export function LeaderboardScreen({
  signedIn,
  accountName,
  weekScore,
  totalScore,
  onOpenAccount,
}: LeaderboardScreenProps): JSX.Element {
  const [scope, setScope] = useState<LeaderboardScope>('week');
  const [board, setBoard] = useState<Leaderboard | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchLeaderboard({
        scope,
        isSignedIn: signedIn,
        userName: accountName,
        userScore: scope === 'week' ? weekScore : totalScore,
      });
      setBoard(result);
    } finally {
      setLoading(false);
    }
  }, [scope, signedIn, accountName, weekScore, totalScore]);

  useEffect(() => {
    load();
  }, [load]);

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

      {loading ? (
        <ActivityIndicator
          accessibilityLabel="Loading leaderboard"
          color={colors.primary}
          style={styles.loader}
        />
      ) : (
        <View style={styles.list}>
          {board?.entries.map(entry => (
            <EntryRow key={`${entry.rank}-${entry.name}`} entry={entry} />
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
    color: colors.white,
    fontSize: 34,
    fontWeight: '900',
    marginTop: 2,
  },
  myRankOf: {
    fontSize: 18,
    fontWeight: '700',
  },
  myRankScore: {
    color: colors.white,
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
