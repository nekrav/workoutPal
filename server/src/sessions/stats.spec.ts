import {
  computeStreak,
  scoreForSession,
  shiftDateKey,
  toLocalDateKey,
  weeklyScore,
  xpForSession,
} from './stats';
import { DayActivityDto } from './dto/day-activity.dto';

const day = (
  logDate: string,
  overrides: Partial<DayActivityDto> = {},
): DayActivityDto => ({
  logDate,
  completedCount: 1,
  xp: 0,
  score: 0,
  activeSeconds: 0,
  ...overrides,
});

describe('stats (server port of the mobile scoring rules)', () => {
  describe('xpForSession', () => {
    it('awards base + 2/min with no bonus', () => {
      // 6 minutes -> 10 + 6*2 = 22
      expect(xpForSession(360, () => 1)).toEqual({ xp: 22, bonus: false });
    });

    it('doubles on a bonus roll', () => {
      expect(xpForSession(360, () => 0)).toEqual({ xp: 44, bonus: true });
    });

    it('counts a sub-minute session as at least one minute', () => {
      expect(xpForSession(20, () => 1)).toEqual({ xp: 12, bonus: false });
    });
  });

  describe('scoreForSession', () => {
    it('is a flat 10 points per minute', () => {
      expect(scoreForSession(360)).toBe(60);
      expect(scoreForSession(90)).toBe(20); // rounds 1.5 -> 2 minutes
      expect(scoreForSession(5)).toBe(10); // floor of 1 minute
    });
  });

  describe('date helpers', () => {
    it('shifts date keys across month boundaries', () => {
      expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28');
      expect(shiftDateKey('2026-07-09', -7)).toBe('2026-07-02');
    });

    it('round-trips a local date key', () => {
      const key = toLocalDateKey(new Date(2026, 6, 9, 23, 30));
      expect(key).toBe('2026-07-09');
    });
  });

  describe('weeklyScore', () => {
    it('sums points within the trailing 7 days only', () => {
      const today = '2026-07-09';
      const activity = [
        day('2026-07-09', { score: 60 }), // today -> included
        day('2026-07-05', { score: 40 }), // within window -> included
        day('2026-07-03', { score: 30 }), // 6 days ago (window edge) -> included
        day('2026-07-02', { score: 100 }), // 7 days ago -> excluded
      ];
      // Window is today + 6 prior days (offsets 0..6): 07-03 is the oldest included.
      expect(weeklyScore(activity, today)).toBe(130);
    });
  });

  describe('computeStreak', () => {
    it('counts consecutive active days back from today', () => {
      const today = '2026-07-09';
      const activity = [
        day('2026-07-09'),
        day('2026-07-08'),
        day('2026-07-07'),
        day('2026-07-05'), // gap on the 6th
      ];
      expect(computeStreak(activity, today)).toBe(3);
    });

    it('survives an empty today but breaks on an earlier gap', () => {
      const today = '2026-07-09';
      const activity = [day('2026-07-08'), day('2026-07-07')];
      expect(computeStreak(activity, today)).toBe(2);
    });

    it('is zero when there is no recent activity', () => {
      expect(computeStreak([day('2026-07-01')], '2026-07-09')).toBe(0);
    });
  });
});
