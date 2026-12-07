/** 0 = Sunday … 6 = Saturday, matching Date.getDay(). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ReminderMode = 'random' | 'ordered' | 'exercise';

export type ReminderPlan = {
  id: string;
  label: string;
  intervalMinutes: number;
  /** Work-window start, 24h "HH:MM". */
  startTime: string;
  /** Work-window end, 24h "HH:MM". */
  endTime: string;
  days: Weekday[];
  mode: ReminderMode;
  /** Set when mode is "exercise"; ignored for "random". */
  exerciseId?: string;
  /** Selected list in delivery order. Absent preserves legacy mode behavior. */
  exerciseIds?: string[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NewReminderPlan = Omit<
  ReminderPlan,
  'id' | 'createdAt' | 'updatedAt'
>;
