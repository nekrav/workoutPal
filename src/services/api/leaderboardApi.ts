import {AUTH_BASE_URL, USE_MOCK_BACKEND, loadSessionToken} from './authApi';

/**
 * Leaderboards for siteclinch.com/demos/repbreak. Real endpoint (when the backend ships):
 *   GET /v1/leaderboard?scope=week|allTime   (Authorization: Bearer <token>)
 *     -> { entries: [...], currentUserEntry, totalPlayers }
 * Ranking is server-authoritative there. Until then, a fixed roster of demo
 * players is ranked locally against the signed-in user's own points so the
 * board is real and populated on-device.
 */

export type LeaderboardScope = 'week' | 'allTime';

export type LeaderboardEntry = {
  playerId?: string;
  rank: number;
  name: string;
  score: number;
  isCurrentUser: boolean;
};

export type Leaderboard = {
  canModerate?: boolean;
  scope: LeaderboardScope;
  entries: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
  totalPlayers: number;
};

type RankInput = {
  name: string;
  score: number;
  isCurrentUser: boolean;
};

type RosterPlayer = {
  name: string;
  week: number;
  allTime: number;
};

export type LeaderboardSubmission = {
  scope: LeaderboardScope;
  claimedScore: number;
  clientGeneratedAt: string;
  antiCheat: {
    scoreUnit: 'points_per_active_minute';
    pointsPerMinute: 10;
    minAcceptedSessionSeconds: 15;
    source: 'local_sqlite_rollup';
  };
};

// Demo competitors. Deterministic so the board is stable between opens.
const ROSTER: RosterPlayer[] = [
  {name: 'Maya “Iron” Chen', week: 720, allTime: 9840},
  {name: 'Deskbound Dan', week: 90, allTime: 1120},
  {name: 'Priya Sprints', week: 560, allTime: 7310},
  {name: 'Coach Malik', week: 810, allTime: 12450},
  {name: 'Standing Steph', week: 430, allTime: 5220},
  {name: 'Lunchbreak Liam', week: 210, allTime: 2680},
  {name: 'Yoga Yuki', week: 640, allTime: 8090},
  {name: 'Cardio Carla', week: 500, allTime: 6140},
  {name: 'Mobility Marco', week: 150, allTime: 1980},
  {name: 'Squat Squad Sam', week: 380, allTime: 4460},
  {name: 'Plank Master Priya', week: 260, allTime: 3300},
  {name: 'Wiggle Wendy', week: 70, allTime: 640},
  {name: 'Hydrate & Hustle Hana', week: 340, allTime: 4020},
  {name: 'Recess Rob', week: 120, allTime: 1550},
  {name: 'Stretchy Sanjay', week: 190, allTime: 2210},
];

const DEFAULT_TOP_N = 20;

export function buildLeaderboardSubmission(input: {
  scope: LeaderboardScope;
  score: number;
  generatedAt?: string;
}): LeaderboardSubmission {
  return {
    scope: input.scope,
    claimedScore: Math.max(0, Math.floor(input.score)),
    clientGeneratedAt: input.generatedAt ?? new Date().toISOString(),
    antiCheat: {
      scoreUnit: 'points_per_active_minute',
      pointsPerMinute: 10,
      minAcceptedSessionSeconds: 15,
      source: 'local_sqlite_rollup',
    },
  };
}

/**
 * Pure ranking: sort by points (desc, stable), number them from 1, and pull out
 * the current user's row even when it falls outside the visible top slice.
 */
export function buildLeaderboard(
  players: RankInput[],
  scope: LeaderboardScope,
  topN: number = DEFAULT_TOP_N,
): Leaderboard {
  const ranked: LeaderboardEntry[] = [...players]
    .sort((a, b) => b.score - a.score)
    .map((player, index) => ({
      rank: index + 1,
      name: player.name,
      score: player.score,
      isCurrentUser: player.isCurrentUser,
    }));

  return {
    scope,
    entries: ranked.slice(0, topN),
    currentUserEntry: ranked.find(entry => entry.isCurrentUser) ?? null,
    totalPlayers: ranked.length,
  };
}

export type FetchLeaderboardInput = {
  scope: LeaderboardScope;
  isSignedIn: boolean;
  userName: string | null;
  userScore: number;
};

export async function fetchLeaderboard({
  scope,
  isSignedIn,
  userName,
  userScore,
}: FetchLeaderboardInput): Promise<Leaderboard> {
  if (USE_MOCK_BACKEND) {
    const players: RankInput[] = ROSTER.map(player => ({
      name: player.name,
      score: scope === 'week' ? player.week : player.allTime,
      isCurrentUser: false,
    }));

    // A signed-in athlete competes; signed-out shows the board as a preview.
    if (isSignedIn) {
      players.push({
        name: userName?.trim() || 'You',
        score: userScore,
        isCurrentUser: true,
      });
    }

    return buildLeaderboard(players, scope);
  }

  const token = await loadSessionToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };

  const response = await fetch(
    `${AUTH_BASE_URL}/v1/leaderboard?scope=${scope}`,
    {headers},
  );

  if (!response.ok) {
    throw new Error('Could not load leaderboard.');
  }

  return (await response.json()) as Leaderboard;
}

export type BlockedLeaderboardPlayer = {playerId: string; name: string};

async function moderationRequest(path: string, method: string) {
  const token = await loadSessionToken();
  if (!token || USE_MOCK_BACKEND) {
    throw new Error(
      'Sign in to your online account to manage leaderboard players.',
    );
  }
  const response = await fetch(`${AUTH_BASE_URL}/v1/leaderboard/${path}`, {
    method,
    headers: {Authorization: `Bearer ${token}`},
  });
  if (!response.ok) {
    throw new Error(
      'Could not update leaderboard preferences. Please try again.',
    );
  }
  return response;
}

export async function moderateLeaderboardPlayer(
  playerId: string,
  action: 'report' | 'block' | 'unblock',
): Promise<void> {
  const endpoint = action === 'report' ? 'report' : 'block';
  await moderationRequest(
    `players/${encodeURIComponent(playerId)}/${endpoint}`,
    action === 'report' ? 'POST' : action === 'block' ? 'PUT' : 'DELETE',
  );
}

export async function fetchBlockedLeaderboardPlayers(): Promise<
  BlockedLeaderboardPlayer[]
> {
  const response = await moderationRequest('blocked-players', 'GET');
  return response.json();
}
