import type {ReminderPlan} from '../models';

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseTimeToMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function formatMinutesAsTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
    2,
    '0',
  )}`;
}

/**
 * Upcoming reminder timestamps for a plan: every `intervalMinutes` inside the
 * work window on the plan's weekdays, strictly after `from`.
 */
export function computeOccurrences(
  plan: ReminderPlan,
  from: Date,
  maxCount = 24,
  horizonDays = 7,
): Date[] {
  const startMinutes = parseTimeToMinutes(plan.startTime);
  const endMinutes = parseTimeToMinutes(plan.endTime);
  const interval = Math.max(5, plan.intervalMinutes);

  if (plan.days.length === 0 || endMinutes < startMinutes) {
    return [];
  }

  const occurrences: Date[] = [];

  for (let dayOffset = 0; dayOffset <= horizonDays; dayOffset += 1) {
    const day = new Date(from.getTime() + dayOffset * DAY_MS);

    if (!plan.days.includes(day.getDay() as ReminderPlan['days'][number])) {
      continue;
    }

    for (
      let minutes = startMinutes;
      minutes <= endMinutes;
      minutes += interval
    ) {
      const occurrence = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        Math.floor(minutes / 60),
        minutes % 60,
        0,
        0,
      );

      if (occurrence.getTime() > from.getTime()) {
        occurrences.push(occurrence);

        if (occurrences.length >= maxCount) {
          return occurrences;
        }
      }
    }
  }

  return occurrences;
}

/** Milliseconds until the next occurrence across all enabled plans, or null. */
export function millisUntilNextReminder(
  plans: ReminderPlan[],
  from: Date,
): number | null {
  let earliest: number | null = null;

  for (const plan of plans) {
    if (!plan.enabled) {
      continue;
    }

    const [next] = computeOccurrences(plan, from, 1);

    if (next && (earliest === null || next.getTime() < earliest)) {
      earliest = next.getTime();
    }
  }

  return earliest === null ? null : earliest - from.getTime();
}
