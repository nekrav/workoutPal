/**
 * @format
 */

import {
  buildLeaderboard,
  buildLeaderboardSubmission,
} from '../src/services/api/leaderboardApi';

const players = (...scores: number[]) =>
  scores.map((score, index) => ({
    name: `P${index}`,
    score,
    isCurrentUser: false,
  }));

describe('buildLeaderboard', () => {
  it('ranks players by score, descending, numbered from 1', () => {
    const board = buildLeaderboard(players(10, 50, 30), 'week');

    expect(board.entries.map(e => [e.rank, e.score])).toEqual([
      [1, 50],
      [2, 30],
      [3, 10],
    ]);
    expect(board.totalPlayers).toBe(3);
    expect(board.scope).toBe('week');
  });

  it('surfaces the current user entry even outside the visible top slice', () => {
    const roster = players(100, 90, 80, 70, 60);
    roster.push({name: 'Me', score: 5, isCurrentUser: true});

    const board = buildLeaderboard(roster, 'allTime', 3);

    expect(board.entries).toHaveLength(3);
    expect(board.entries.some(e => e.isCurrentUser)).toBe(false);
    expect(board.currentUserEntry).toMatchObject({
      rank: 6,
      name: 'Me',
      score: 5,
      isCurrentUser: true,
    });
    expect(board.totalPlayers).toBe(6);
  });

  it('places the current user by score among the field', () => {
    const roster = players(100, 40, 20);
    roster.push({name: 'Me', score: 55, isCurrentUser: true});

    const board = buildLeaderboard(roster, 'week');
    const me = board.entries.find(e => e.isCurrentUser);

    expect(me?.rank).toBe(2); // between 100 and 40
  });

  it('builds server submission payload with anti-cheat scoring metadata', () => {
    expect(
      buildLeaderboardSubmission({
        scope: 'week',
        score: 42.8,
        generatedAt: '2026-07-12T00:00:00.000Z',
      }),
    ).toEqual({
      scope: 'week',
      claimedScore: 42,
      clientGeneratedAt: '2026-07-12T00:00:00.000Z',
      antiCheat: {
        scoreUnit: 'points_per_active_minute',
        pointsPerMinute: 10,
        minAcceptedSessionSeconds: 15,
        source: 'local_sqlite_rollup',
      },
    });
  });
});
