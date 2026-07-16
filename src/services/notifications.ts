import type {Exercise, ReminderPlan} from '../models';
import {computeDailyPlanOccurrences} from './dailyPlans';
import {computeOccurrences} from './scheduler';

/**
 * Thin wrapper around Notifee. The native module only exists after a full
 * rebuild (pod install / gradle sync), and never exists under Jest, so it is
 * required lazily and every entry point degrades to a no-op when unavailable.
 */

type NotifeeModule = {
  notifee: any;
  TriggerType: any;
  AndroidImportance: any;
  EventType: any;
};

const CHANNEL_ID = 'movement-reminders';
const SILENT_CHANNEL_ID = 'movement-reminders-silent';
const TOTAL_SCHEDULED_LIMIT = 48; // iOS caps pending notifications at 64.

let cachedModule: NotifeeModule | null | undefined;

function loadNotifee(): NotifeeModule | null {
  if (cachedModule !== undefined) {
    return cachedModule;
  }

  try {
    const module = require('@notifee/react-native');
    cachedModule = {
      notifee: module.default,
      TriggerType: module.TriggerType,
      AndroidImportance: module.AndroidImportance,
      EventType: module.EventType,
    };
  } catch {
    cachedModule = null;
  }

  return cachedModule;
}

export function isNotificationSupportAvailable(): boolean {
  return loadNotifee() !== null;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  const loaded = loadNotifee();

  if (!loaded) {
    return false;
  }

  try {
    const settings = await loaded.notifee.requestPermission();
    await loaded.notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Movement reminders',
      importance: loaded.AndroidImportance.HIGH,
    });
    await loaded.notifee.createChannel({
      id: SILENT_CHANNEL_ID,
      name: 'Silent movement reminders',
      importance: loaded.AndroidImportance.HIGH,
      sound: undefined,
      vibration: false,
    });

    // authorizationStatus: 0 denied, 1 authorized, 2 provisional.
    return settings.authorizationStatus >= 1;
  } catch {
    return false;
  }
}

const reminderTitles = [
  'Time to move! 💪',
  'Desk break time 🧘',
  'Your body called — it wants a stretch',
  'Quick break, big payoff ⚡',
  'Stand up, superstar ⭐',
];

function pickExerciseForOccurrence(
  plan: ReminderPlan,
  exercises: Exercise[],
  random: () => number,
): Exercise | null {
  if (plan.mode === 'exercise' && plan.exerciseId) {
    return exercises.find(item => item.id === plan.exerciseId) ?? null;
  }

  if (exercises.length === 0) {
    return null;
  }

  return exercises[Math.floor(random() * exercises.length)];
}

/**
 * Replace all pending reminder notifications with the next occurrences of the
 * enabled plans. Call on app open and whenever plans change — the schedule
 * horizon refreshes itself each time the user returns.
 */
export async function rescheduleReminders(
  plans: ReminderPlan[],
  exercises: Exercise[],
  from: Date = new Date(),
  random: () => number = Math.random,
): Promise<number> {
  const loaded = loadNotifee();

  if (!loaded) {
    return 0;
  }

  try {
    await loaded.notifee.cancelTriggerNotifications();

    const enabledPlans = plans.filter(plan => plan.enabled);
    const perPlanLimit = Math.max(
      1,
      Math.floor(TOTAL_SCHEDULED_LIMIT / Math.max(1, enabledPlans.length)),
    );
    let scheduled = 0;

    for (const plan of enabledPlans) {
      const occurrences = computeOccurrences(plan, from, perPlanLimit);

      for (const occurrence of occurrences) {
        const exercise = pickExerciseForOccurrence(plan, exercises, random);

        if (!exercise) {
          continue;
        }

        const title =
          reminderTitles[Math.floor(random() * reminderTitles.length)];

        await loaded.notifee.createTriggerNotification(
          {
            title,
            body: `${exercise.name} • ${exercise.durationMinutes} min — tap to start`,
            data: {exerciseId: exercise.id},
            android: {
              channelId: CHANNEL_ID,
              pressAction: {id: 'default'},
              smallIcon: 'ic_launcher',
            },
          },
          {
            type: loaded.TriggerType.TIMESTAMP,
            timestamp: occurrence.getTime(),
          },
        );
        scheduled += 1;
      }
    }

    return scheduled;
  } catch {
    return 0;
  }
}

export type WorkoutNotificationRequest = {
  exerciseId: string;
  durationSeconds: number | null;
};

/** Adds daily-plan reminders without replacing the general reminder schedule. */
export async function scheduleDailyWorkoutPlans(
  plans: import('../models').DailyWorkoutPlan[],
  exercises: Exercise[],
  from: Date = new Date(),
  random: () => number = Math.random,
): Promise<number> {
  const loaded = loadNotifee();
  if (!loaded) {
    return 0;
  }

  try {
    let scheduled = 0;

    for (const plan of plans) {
      const occurrences = computeDailyPlanOccurrences(plan, from, 16, random);
      for (const occurrence of occurrences) {
        const exercise = exercises.find(
          item => item.id === occurrence.exerciseId,
        );
        if (!exercise) {
          continue;
        }
        const minutes = Math.max(
          1,
          Math.round(occurrence.durationSeconds / 60),
        );
        await loaded.notifee.createTriggerNotification(
          {
            title: `${plan.label} · time to move`,
            body: `${exercise.name} • ${minutes} min — tap to begin`,
            data: {
              exerciseId: exercise.id,
              durationSeconds: String(occurrence.durationSeconds),
              dailyPlanId: plan.id,
            },
            android: {
              channelId:
                plan.notificationSound === 'silent'
                  ? SILENT_CHANNEL_ID
                  : CHANNEL_ID,
              pressAction: {id: 'default'},
              smallIcon: 'ic_launcher',
            },
            ios:
              plan.notificationSound === 'silent'
                ? undefined
                : {sound: 'default'},
          },
          {
            type: loaded.TriggerType.TIMESTAMP,
            timestamp: occurrence.at.getTime(),
          },
        );
        scheduled += 1;
      }
    }

    return scheduled;
  } catch {
    return 0;
  }
}

function notificationRequest(data: any): WorkoutNotificationRequest | null {
  const exerciseId = data?.exerciseId;
  if (typeof exerciseId !== 'string') {
    return null;
  }
  const parsed = Number(data?.durationSeconds);
  return {
    exerciseId,
    durationSeconds: Number.isFinite(parsed) && parsed > 0 ? parsed : null,
  };
}

export async function getInitialWorkoutRequest(): Promise<WorkoutNotificationRequest | null> {
  const loaded = loadNotifee();
  if (!loaded) {
    return null;
  }
  try {
    const initial = await loaded.notifee.getInitialNotification();
    return notificationRequest(initial?.notification?.data);
  } catch {
    return null;
  }
}

export function subscribeToWorkoutNotificationOpens(
  onOpen: (request: WorkoutNotificationRequest) => void,
): () => void {
  const loaded = loadNotifee();
  if (!loaded) {
    return () => undefined;
  }
  try {
    return loaded.notifee.onForegroundEvent(
      ({type, detail}: {type: number; detail: any}) => {
        const request = notificationRequest(detail?.notification?.data);
        if (type === loaded.EventType.PRESS && request) {
          onOpen(request);
        }
      },
    );
  } catch {
    return () => undefined;
  }
}

/** Exercise id from the notification that cold-started the app, if any. */
export async function getInitialExerciseId(): Promise<string | null> {
  const loaded = loadNotifee();

  if (!loaded) {
    return null;
  }

  try {
    const initial = await loaded.notifee.getInitialNotification();
    const exerciseId = initial?.notification?.data?.exerciseId;
    return typeof exerciseId === 'string' ? exerciseId : null;
  } catch {
    return null;
  }
}

/** Fires the callback when a reminder is tapped while the app is running. */
export function subscribeToNotificationOpens(
  onOpen: (exerciseId: string) => void,
): () => void {
  const loaded = loadNotifee();

  if (!loaded) {
    return () => undefined;
  }

  try {
    return loaded.notifee.onForegroundEvent(
      ({type, detail}: {type: number; detail: any}) => {
        const exerciseId = detail?.notification?.data?.exerciseId;

        if (type === loaded.EventType.PRESS && typeof exerciseId === 'string') {
          onOpen(exerciseId);
        }
      },
    );
  } catch {
    return () => undefined;
  }
}

/**
 * Notifee requires a background handler to be registered from the app entry
 * point (index.js). Pressing a reminder launches the app, so there is nothing
 * extra to do here — but the handler must exist.
 */
export function registerBackgroundEvents(): void {
  const loaded = loadNotifee();

  if (!loaded) {
    return;
  }

  try {
    loaded.notifee.onBackgroundEvent(async () => undefined);
  } catch {
    // Nothing to register without the native module.
  }
}
