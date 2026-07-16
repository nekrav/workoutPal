import type {DayActivity, SessionLog} from '../models';
import {toLocalDateKey} from './stats';

export type HistoryCalendarDay = {
  dateKey: string;
  dayOfMonth: number;
  weekdayLetter: string;
  completedCount: number;
  activeSeconds: number;
  xp: number;
  score: number;
  goalMet: boolean;
  isToday: boolean;
};

export type WorkoutDayDetail = {
  dateKey: string;
  completedCount: number;
  stoppedCount: number;
  activeSeconds: number;
  xp: number;
  score: number;
  goalMet: boolean;
  sessions: SessionLog[];
};

function dateAtNoon(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function addDays(dateKey: string, offset: number): string {
  const date = dateAtNoon(dateKey);
  date.setDate(date.getDate() + offset);
  return toLocalDateKey(date);
}

function activityFor(
  dayActivity: DayActivity[],
  dateKey: string,
): DayActivity | null {
  return dayActivity.find(day => day.logDate === dateKey) ?? null;
}

export function buildWorkoutHistoryCalendar(input: {
  todayKey: string;
  dayActivity: DayActivity[];
  dailyGoal: number;
  days?: number;
}): HistoryCalendarDay[] {
  const days = input.days ?? 28;
  return Array.from({length: days}, (_, index) => {
    const offset = index - (days - 1);
    const dateKey = addDays(input.todayKey, offset);
    const date = dateAtNoon(dateKey);
    const activity = activityFor(input.dayActivity, dateKey);
    const completedCount = activity?.completedCount ?? 0;

    return {
      dateKey,
      dayOfMonth: date.getDate(),
      weekdayLetter: date
        .toLocaleDateString(undefined, {weekday: 'short'})
        .slice(0, 1),
      completedCount,
      activeSeconds: activity?.activeSeconds ?? 0,
      xp: activity?.xp ?? 0,
      score: activity?.score ?? 0,
      goalMet: completedCount >= input.dailyGoal,
      isToday: dateKey === input.todayKey,
    };
  });
}

export function buildWorkoutDayDetail(input: {
  dateKey: string;
  dayActivity: DayActivity[];
  recentSessions: SessionLog[];
  dailyGoal: number;
}): WorkoutDayDetail {
  const activity = activityFor(input.dayActivity, input.dateKey);
  const sessions = input.recentSessions
    .filter(session => session.logDate === input.dateKey)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  const completedCount =
    activity?.completedCount ??
    sessions.filter(session => session.status === 'completed').length;

  return {
    dateKey: input.dateKey,
    completedCount,
    stoppedCount: sessions.filter(session => session.status === 'stopped')
      .length,
    activeSeconds:
      activity?.activeSeconds ??
      sessions.reduce((sum, session) => sum + session.actualSeconds, 0),
    xp: activity?.xp ?? sessions.reduce((sum, session) => sum + session.xp, 0),
    score:
      activity?.score ??
      sessions.reduce((sum, session) => sum + session.score, 0),
    goalMet: completedCount >= input.dailyGoal,
    sessions,
  };
}
