import {
  LeaderboardDto,
  LeaderboardEntryDto,
  LeaderboardScope,
} from './dto/leaderboard.dto';

export interface RankInput {
  playerId?: string;
  name: string;
  score: number;
  isCurrentUser: boolean;
}

export const DEFAULT_TOP_N = 20;

/**
 * Pure ranking, ported verbatim from the mobile `buildLeaderboard`: sort by
 * points (desc, stable), number from 1, take the visible slice, and always pull
 * out the current user's row even when it falls outside that slice.
 */
export function buildLeaderboard(
  players: RankInput[],
  scope: LeaderboardScope,
  topN: number = DEFAULT_TOP_N,
  hidden: ReadonlySet<string> = new Set(),
): LeaderboardDto {
  const ranked: LeaderboardEntryDto[] = [...players]
    .sort((a, b) => b.score - a.score)
    .map((player, index) => ({
      ...(player.playerId ? { playerId: player.playerId } : {}),
      rank: index + 1,
      name: player.name,
      score: player.score,
      isCurrentUser: player.isCurrentUser,
    }));

  return {
    scope,
    entries: ranked
      .filter((player) => !player.playerId || !hidden.has(player.playerId))
      .slice(0, topN),
    currentUserEntry: ranked.find((entry) => entry.isCurrentUser) ?? null,
    totalPlayers: ranked.length,
  };
}

interface RosterPlayer {
  name: string;
  week: number;
  allTime: number;
}

/**
 * Demo competitors, identical to the mobile roster. They keep the board
 * populated and believable while the real user base grows; real registered
 * users are ranked in alongside them.
 */
export const ROSTER: RosterPlayer[] = [
  { name: 'Maya “Iron” Chen', week: 720, allTime: 9840 },
  { name: 'Deskbound Dan', week: 90, allTime: 1120 },
  { name: 'Priya Sprints', week: 560, allTime: 7310 },
  { name: 'Coach Malik', week: 810, allTime: 12450 },
  { name: 'Standing Steph', week: 430, allTime: 5220 },
  { name: 'Lunchbreak Liam', week: 210, allTime: 2680 },
  { name: 'Yoga Yuki', week: 640, allTime: 8090 },
  { name: 'Cardio Carla', week: 500, allTime: 6140 },
  { name: 'Mobility Marco', week: 150, allTime: 1980 },
  { name: 'Squat Squad Sam', week: 380, allTime: 4460 },
  { name: 'Plank Master Priya', week: 260, allTime: 3300 },
  { name: 'Wiggle Wendy', week: 70, allTime: 640 },
  { name: 'Hydrate & Hustle Hana', week: 340, allTime: 4020 },
  { name: 'Recess Rob', week: 120, allTime: 1550 },
  { name: 'Stretchy Sanjay', week: 190, allTime: 2210 },
];

export function rosterAsInputs(scope: LeaderboardScope): RankInput[] {
  return ROSTER.map((player) => ({
    name: player.name,
    score: scope === 'week' ? player.week : player.allTime,
    isCurrentUser: false,
  }));
}
