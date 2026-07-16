/**
 * @format
 */

import type {DayActivity, ReminderPlan} from '../src/models';
import {
  computeOccurrences,
  millisUntilNextReminder,
  parseTimeToMinutes,
} from '../src/services/scheduler';
import {
  computeStreak,
  scoreForSession,
  toLocalDateKey,
  weeklyScore,
  weekOverview,
  xpForSession,
} from '../src/services/stats';

const day = (
  logDate: string,
  completedCount = 1,
  score = completedCount * 30,
): DayActivity => ({
  logDate,
  completedCount,
  xp: completedCount * 16,
  score,
  activeSeconds: completedCount * 180,
});

describe('stats', () => {
  it('formats local date keys', () => {
    expect(toLocalDateKey(new Date(2026, 6, 6, 23, 30))).toBe('2026-07-06');
    expect(toLocalDateKey(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
  });

  it('computes an empty streak', () => {
    expect(computeStreak([], '2026-07-06')).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    const activity = [day('2026-07-04'), day('2026-07-05'), day('2026-07-06')];
    expect(computeStreak(activity, '2026-07-06')).toBe(3);
  });

  it('keeps the streak alive when today has no session yet', () => {
    const activity = [day('2026-07-04'), day('2026-07-05')];
    expect(computeStreak(activity, '2026-07-06')).toBe(2);
  });

  it('breaks the streak on a gap', () => {
    const activity = [day('2026-07-02'), day('2026-07-03'), day('2026-07-06')];
    expect(computeStreak(activity, '2026-07-06')).toBe(1);
  });

  it('ignores days with only stopped sessions', () => {
    const activity = [day('2026-07-05', 0), day('2026-07-06')];
    expect(computeStreak(activity, '2026-07-06')).toBe(1);
  });

  it('builds a 7-day week overview ending today', () => {
    const overview = weekOverview([day('2026-07-06', 2)], '2026-07-06');

    expect(overview).toHaveLength(7);
    expect(overview[0].dateKey).toBe('2026-06-30');
    expect(overview[6]).toMatchObject({
      dateKey: '2026-07-06',
      completedCount: 2,
      isToday: true,
      weekdayLetter: 'M',
    });
  });

  it('awards base XP plus time, with a lucky-double bonus', () => {
    expect(xpForSession(180, () => 0.99)).toEqual({xp: 16, bonus: false});
    expect(xpForSession(180, () => 0)).toEqual({xp: 32, bonus: true});
    // Sub-minute sessions round up to one minute of credit.
    expect(xpForSession(20, () => 0.99)).toEqual({xp: 12, bonus: false});
  });

  it('scores 10 points per minute (min one minute)', () => {
    expect(scoreForSession(300)).toBe(50); // 5 min
    expect(scoreForSession(180)).toBe(30); // 3 min
    expect(scoreForSession(20)).toBe(10); // rounds up to 1 min
    expect(scoreForSession(90)).toBe(20); // 1.5 min rounds to 2
  });

  it('sums points earned in the trailing 7 days', () => {
    const activity = [
      day('2026-06-28', 1, 500), // 8 days ago — excluded
      day('2026-07-01', 1, 200),
      day('2026-07-06', 1, 90),
    ];
    expect(weeklyScore(activity, '2026-07-06')).toBe(290);
  });
});

describe('scheduler', () => {
  const hourlyPlan: ReminderPlan = {
    id: 'plan_1',
    label: 'Every hour · 09:00–17:00',
    intervalMinutes: 60,
    startTime: '09:00',
    endTime: '17:00',
    days: [1, 2, 3, 4, 5],
    mode: 'random',
    enabled: true,
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
  };

  it('parses HH:MM times', () => {
    expect(parseTimeToMinutes('09:00')).toBe(540);
    expect(parseTimeToMinutes('17:30')).toBe(1050);
  });

  it('finds the next occurrence inside the work window', () => {
    // Wednesday 2026-07-08, 10:30 local.
    const from = new Date(2026, 6, 8, 10, 30);
    const occurrences = computeOccurrences(hourlyPlan, from, 3);

    expect(occurrences.map(item => item.getHours())).toEqual([11, 12, 13]);
    expect(occurrences[0].getMinutes()).toBe(0);
  });

  it('rolls past the window end into the next scheduled day', () => {
    // Friday 2026-07-10, 18:00 — after the window; next slot is Monday 09:00.
    const from = new Date(2026, 6, 10, 18, 0);
    const [next] = computeOccurrences(hourlyPlan, from, 1);

    expect(next.getDay()).toBe(1);
    expect(next.getHours()).toBe(9);
  });

  it('skips days outside the plan', () => {
    // Saturday 2026-07-11 is not in Mon–Fri.
    const from = new Date(2026, 6, 11, 10, 0);
    const [next] = computeOccurrences(hourlyPlan, from, 1);

    expect(next.getDay()).toBe(1);
  });

  it('returns nothing for an empty day selection', () => {
    const plan = {...hourlyPlan, days: [] as ReminderPlan['days']};
    expect(computeOccurrences(plan, new Date(2026, 6, 8, 10, 30))).toEqual([]);
  });

  it('computes the wait until the next enabled reminder', () => {
    const from = new Date(2026, 6, 8, 10, 30);

    expect(millisUntilNextReminder([hourlyPlan], from)).toBe(30 * 60 * 1000);
    expect(
      millisUntilNextReminder([{...hourlyPlan, enabled: false}], from),
    ).toBeNull();
    expect(millisUntilNextReminder([], from)).toBeNull();
  });
});
