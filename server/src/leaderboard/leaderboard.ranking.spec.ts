import {
  buildLeaderboard,
  RankInput,
  ROSTER,
  rosterAsInputs,
} from './leaderboard.ranking';

describe('buildLeaderboard (server port of the mobile ranking)', () => {
  const players: RankInput[] = [
    { name: 'Alice', score: 100, isCurrentUser: false },
    { name: 'Bob', score: 300, isCurrentUser: false },
    { name: 'You', score: 200, isCurrentUser: true },
  ];

  it('ranks by score descending and numbers from 1', () => {
    const board = buildLeaderboard(players, 'week');
    expect(board.entries.map((e) => [e.rank, e.name])).toEqual([
      [1, 'Bob'],
      [2, 'You'],
      [3, 'Alice'],
    ]);
    expect(board.scope).toBe('week');
    expect(board.totalPlayers).toBe(3);
  });

  it('pulls out the current user even outside the visible slice', () => {
    const many: RankInput[] = Array.from({ length: 30 }, (_, i) => ({
      name: `P${i}`,
      score: 1000 - i,
      isCurrentUser: false,
    }));
    many.push({ name: 'You', score: 1, isCurrentUser: true });

    const board = buildLeaderboard(many, 'allTime', 20);
    expect(board.entries).toHaveLength(20);
    expect(board.entries.some((e) => e.isCurrentUser)).toBe(false);
    expect(board.currentUserEntry).toMatchObject({
      name: 'You',
      rank: 31,
      isCurrentUser: true,
    });
  });

  it('returns a null currentUserEntry when nobody is flagged', () => {
    const board = buildLeaderboard(
      players.map((p) => ({ ...p, isCurrentUser: false })),
      'week',
    );
    expect(board.currentUserEntry).toBeNull();
  });
});

describe('rosterAsInputs', () => {
  it('maps the demo roster to the requested scope', () => {
    expect(rosterAsInputs('week')).toHaveLength(ROSTER.length);
    const first = rosterAsInputs('allTime')[0];
    expect(first.score).toBe(ROSTER[0].allTime);
    expect(first.isCurrentUser).toBe(false);
  });
});
