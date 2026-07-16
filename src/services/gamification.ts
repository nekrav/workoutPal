import type {DayActivity, SessionLog} from '../models';
import {SCORE_PER_MINUTE} from './stats';

export type PlayerRank = {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
};

export type Badge = {
  id: string;
  emoji: string;
  title: string;
  description: string;
  unlocked: boolean;
};

export type DailyQuest = {
  id: string;
  title: string;
  progress: number;
  target: number;
  xpReward: number;
  complete: boolean;
};

export type StreakShield = {
  earned: number;
  available: number;
  message: string;
};

export type GamificationSummary = {
  rank: PlayerRank;
  badges: Badge[];
  quests: DailyQuest[];
  streakShield: StreakShield;
};

function rankTitle(level: number): string {
  if (level >= 20) {
    return 'Desk Athlete';
  }
  if (level >= 12) {
    return 'Momentum Machine';
  }
  if (level >= 7) {
    return 'Streak Builder';
  }
  if (level >= 3) {
    return 'Break Rookie';
  }
  return 'Fresh Starter';
}

export function playerRank(totalXp: number): PlayerRank {
  let level = 1;
  let floor = 0;
  let next = 100;

  while (totalXp >= next) {
    level += 1;
    floor = next;
    next += 100 + (level - 1) * 35;
  }

  const currentLevelXp = Math.max(0, totalXp - floor);
  const nextLevelXp = Math.max(1, next - floor);

  return {
    level,
    title: rankTitle(level),
    currentLevelXp,
    nextLevelXp,
    progress: Math.min(1, currentLevelXp / nextLevelXp),
  };
}

export function buildBadges(input: {
  streak: number;
  totalSessions: number;
  totalMinutes: number;
  totalXp: number;
}): Badge[] {
  return [
    {
      id: 'first-break',
      emoji: '✅',
      title: 'First Break',
      description: 'Finish your first movement break.',
      unlocked: input.totalSessions >= 1,
    },
    {
      id: 'three-day-fire',
      emoji: '🔥',
      title: '3-Day Fire',
      description: 'Keep a streak alive for 3 days.',
      unlocked: input.streak >= 3,
    },
    {
      id: 'ten-breaks',
      emoji: '💪',
      title: '10 Break Club',
      description: 'Complete 10 total breaks.',
      unlocked: input.totalSessions >= 10,
    },
    {
      id: 'hour-moved',
      emoji: '⏱',
      title: 'Hour Moved',
      description: 'Reach 60 total active minutes.',
      unlocked: input.totalMinutes >= 60,
    },
    {
      id: 'xp-hunter',
      emoji: '⚡',
      title: 'XP Hunter',
      description: 'Earn 500 total XP.',
      unlocked: input.totalXp >= 500,
    },
    {
      id: 'unstoppable',
      emoji: '🛡',
      title: 'Unstoppable',
      description: 'Reach a 7-day streak.',
      unlocked: input.streak >= 7,
    },
  ];
}

export function buildDailyQuests(input: {
  todayCompleted: number;
  dailyGoal: number;
  recentSessions: SessionLog[];
}): DailyQuest[] {
  const todayCompletedSessions = input.recentSessions.filter(
    session => session.status === 'completed',
  );
  const todayActiveSeconds = todayCompletedSessions.reduce(
    (sum, session) => sum + session.actualSeconds,
    0,
  );
  const todayScore = Math.round(todayActiveSeconds / 60) * SCORE_PER_MINUTE;

  return [
    {
      id: 'daily-goal',
      title: 'Hit today’s break goal',
      progress: Math.min(input.todayCompleted, input.dailyGoal),
      target: input.dailyGoal,
      xpReward: 25,
      complete: input.todayCompleted >= input.dailyGoal,
    },
    {
      id: 'five-minutes',
      title: 'Move for 5 minutes',
      progress: Math.min(Math.round(todayActiveSeconds / 60), 5),
      target: 5,
      xpReward: 15,
      complete: todayActiveSeconds >= 5 * 60,
    },
    {
      id: 'score-quest',
      title: 'Earn 50 points today',
      progress: Math.min(todayScore, 50),
      target: 50,
      xpReward: 20,
      complete: todayScore >= 50,
    },
  ];
}

export function buildStreakShield(activity: DayActivity[]): StreakShield {
  const completedDays = activity.filter(day => day.completedCount > 0).length;
  const earned = Math.floor(completedDays / 5);
  const available = Math.min(2, earned);

  return {
    earned,
    available,
    message:
      available > 0
        ? `${available} shield${
            available === 1 ? '' : 's'
          } banked for a missed day.`
        : 'Complete 5 active days to earn a streak shield.',
  };
}

export function buildGamificationSummary(input: {
  streak: number;
  totalXp: number;
  totalSessions: number;
  totalMinutes: number;
  todayCompleted: number;
  dailyGoal: number;
  recentSessions: SessionLog[];
  dayActivity: DayActivity[];
}): GamificationSummary {
  return {
    rank: playerRank(input.totalXp),
    badges: buildBadges(input),
    quests: buildDailyQuests(input),
    streakShield: buildStreakShield(input.dayActivity),
  };
}
