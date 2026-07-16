import type {DayActivity} from '../models';

export type XpAward = {
  xp: number;
  bonus: boolean;
};

export type WeekDayOverview = {
  dateKey: string;
  weekdayLetter: string;
  completedCount: number;
  isToday: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const BASE_SESSION_XP = 10;
const XP_PER_MINUTE = 2;
const BONUS_CHANCE = 0.15;

export const SCORE_PER_MINUTE = 10;

/** Local calendar date key (YYYY-MM-DD) — not UTC, so late-evening sessions count toward the right day. */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parse a YYYY-MM-DD key at local noon so day arithmetic survives DST shifts. */
function dateKeyToNoon(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1, 12, 0, 0, 0);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  return toLocalDateKey(
    new Date(dateKeyToNoon(dateKey).getTime() + deltaDays * DAY_MS),
  );
}

/**
 * XP for a finished session: a small base plus time-on-feet, with an
 * occasional surprise double (variable reward, the Duolingo way).
 */
export function xpForSession(
  actualSeconds: number,
  random: () => number = Math.random,
): XpAward {
  const minutes = Math.max(1, Math.round(actualSeconds / 60));
  const base = BASE_SESSION_XP + minutes * XP_PER_MINUTE;
  const bonus = random() < BONUS_CHANCE;
  return {xp: bonus ? base * 2 : base, bonus};
}

/** Leaderboard points for a session: a flat 10 per minute of exercise. */
export function scoreForSession(actualSeconds: number): number {
  const minutes = Math.max(1, Math.round(actualSeconds / 60));
  return minutes * SCORE_PER_MINUTE;
}

/** Total points earned in the trailing 7 days (today included). */
export function weeklyScore(activity: DayActivity[], todayKey: string): number {
  const windowKeys = new Set(
    Array.from({length: 7}, (_, offset) => shiftDateKey(todayKey, -offset)),
  );

  return activity
    .filter(day => windowKeys.has(day.logDate))
    .reduce((sum, day) => sum + day.score, 0);
}

/**
 * Consecutive days with at least one completed session, counting back from
 * today. A streak survives an empty "today" (it is merely at risk) but breaks
 * on any earlier gap.
 */
export function computeStreak(
  activity: DayActivity[],
  todayKey: string,
): number {
  const activeDays = new Set(
    activity.filter(day => day.completedCount > 0).map(day => day.logDate),
  );

  let cursor = activeDays.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  let streak = 0;

  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return streak;
}

/** The trailing 7 days (oldest first) for the streak-week row. */
export function weekOverview(
  activity: DayActivity[],
  todayKey: string,
): WeekDayOverview[] {
  const byDate = new Map(
    activity.map(day => [day.logDate, day.completedCount]),
  );
  const days: WeekDayOverview[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dateKey = shiftDateKey(todayKey, -offset);
    days.push({
      dateKey,
      weekdayLetter: WEEKDAY_LETTERS[dateKeyToNoon(dateKey).getDay()],
      completedCount: byDate.get(dateKey) ?? 0,
      isToday: offset === 0,
    });
  }

  return days;
}
