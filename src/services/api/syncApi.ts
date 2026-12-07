import type {
  Account,
  Exercise,
  ReminderPlan,
  MuscleGroup,
  DailyWorkoutPlan,
  DayActivity,
  ExerciseMastery,
  OnboardingAssessment,
  RecoveryCheckIn,
  SessionLog,
} from '../../models';
import {
  deleteSetting,
  getSetting,
  setSetting,
} from '../../database/workoutDatabase';
import {AUTH_BASE_URL, USE_MOCK_BACKEND, loadSessionToken} from './authApi';

const PENDING_SYNC_KEY = 'sync.pendingPayload';
const pendingKey = (id?: string | null) =>
  `${PENDING_SYNC_KEY}.${id ?? 'guest'}`;
let syncQueue: Promise<unknown> = Promise.resolve();
let lastGeneratedAt = 0;
function nextGeneratedAt(): string {
  lastGeneratedAt = Math.max(Date.now(), lastGeneratedAt + 1);
  return new Date(lastGeneratedAt).toISOString();
}
const LAST_SYNCED_AT_KEY = 'sync.lastSyncedAt';
const LAST_SYNC_ERROR_KEY = 'sync.lastError';
const MOCK_REMOTE_SYNC_KEY = 'sync.mockRemoteSnapshot';

export type WeeklyMuscleFocus = {
  weekStart: string;
  muscleGroups: MuscleGroup[];
};
export type WorkoutSyncPayload = {
  schemaVersion: 1;
  generatedAt: string;
  account: Pick<Account, 'id' | 'email' | 'displayName'> | null;
  profile: {
    dailyGoal: number;
    onboardingAssessment: OnboardingAssessment | null;
    themeMode?: 'light' | 'dark';
    weeklyMuscleFocus?: WeeklyMuscleFocus[];
  };
  progress: {
    dayActivity: DayActivity[];
    recentSessions: SessionLog[];
    exerciseMastery: ExerciseMastery[];
    recoveryCheckIns: RecoveryCheckIn[];
  };
  plans: DailyWorkoutPlan[];
  reminders?: ReminderPlan[];
  exercises?: Exercise[];
};

export type WorkoutSyncStatus = {
  lastSyncedAt: string | null;
  lastError: string | null;
  hasPendingPayload: boolean;
};

export type WorkoutSyncResult =
  | {status: 'synced'; syncedAt: string}
  | {status: 'queued'; reason: string};

export type BuildWorkoutSyncPayloadInput = {
  account: Account | null;
  dailyGoal: number;
  onboardingAssessment: OnboardingAssessment | null;
  dayActivity: DayActivity[];
  recentSessions: SessionLog[];
  exerciseMastery?: ExerciseMastery[];
  recoveryCheckIns?: RecoveryCheckIn[];
  dailyPlans: DailyWorkoutPlan[];
  themeMode?: 'light' | 'dark';
  weeklyMuscleFocus?: WeeklyMuscleFocus[];
  reminders?: ReminderPlan[];
  exercises?: Exercise[];
  generatedAt?: string;
};

function safeJsonParse<T>(value: string | null): T | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function buildWorkoutSyncPayload({
  account,
  dailyGoal,
  onboardingAssessment,
  dayActivity,
  recentSessions,
  exerciseMastery = [],
  recoveryCheckIns = [],
  dailyPlans,
  themeMode,
  weeklyMuscleFocus,
  reminders,
  exercises,
  generatedAt = nextGeneratedAt(),
}: BuildWorkoutSyncPayloadInput): WorkoutSyncPayload {
  return {
    schemaVersion: 1,
    generatedAt,
    account: account
      ? {
          id: account.id,
          email: account.email,
          displayName: account.displayName,
        }
      : null,
    profile: {
      dailyGoal,
      onboardingAssessment,
      ...(themeMode !== undefined ? {themeMode} : {}),
      ...(weeklyMuscleFocus !== undefined ? {weeklyMuscleFocus} : {}),
    },
    progress: {
      dayActivity: [...dayActivity].sort((a, b) =>
        a.logDate.localeCompare(b.logDate),
      ),
      recentSessions: [...recentSessions].sort((a, b) =>
        b.completedAt.localeCompare(a.completedAt),
      ),
      exerciseMastery: [...exerciseMastery].sort((a, b) =>
        a.exerciseId.localeCompare(b.exerciseId),
      ),
      recoveryCheckIns: [...recoveryCheckIns].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    },
    ...(reminders !== undefined ? {reminders} : {}),
    ...(exercises !== undefined ? {exercises} : {}),
    plans: [...dailyPlans].sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
  };
}

async function markQueued(
  payload: WorkoutSyncPayload,
  reason: string,
): Promise<WorkoutSyncResult> {
  await Promise.all([
    setSetting(pendingKey(payload.account?.id), JSON.stringify(payload)),
    setSetting(LAST_SYNC_ERROR_KEY, reason),
  ]);
  return {status: 'queued', reason};
}

async function markSynced(
  payload: WorkoutSyncPayload,
): Promise<WorkoutSyncResult> {
  const syncedAt = new Date().toISOString();
  await Promise.all([
    setSetting(LAST_SYNCED_AT_KEY, syncedAt),
    deleteSetting(pendingKey(payload.account?.id)),
    deleteSetting(LAST_SYNC_ERROR_KEY),
    USE_MOCK_BACKEND
      ? setSetting(MOCK_REMOTE_SYNC_KEY, JSON.stringify(payload))
      : Promise.resolve(),
  ]);
  return {status: 'synced', syncedAt};
}

async function pushPayload(
  payload: WorkoutSyncPayload,
  token: string,
): Promise<void> {
  const response = await fetch(`${AUTH_BASE_URL}/v1/sync/workout-data`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      response.status === 409
        ? 'Sync conflict: newer server data exists. Fetch it before retrying.'
        : `Sync failed with HTTP ${response.status}`,
    );
  }
  const result: {status?: unknown; syncedAt?: unknown} | null =
    await response.json();
  if (
    !result ||
    typeof result !== 'object' ||
    !('status' in result) ||
    result.status !== 'synced' ||
    !('syncedAt' in result) ||
    typeof result.syncedAt !== 'string' ||
    !Number.isFinite(Date.parse(result.syncedAt))
  ) {
    throw new Error('Server did not acknowledge workout sync.');
  }
}

async function syncWorkoutDataNow(
  payload: WorkoutSyncPayload,
): Promise<WorkoutSyncResult> {
  const token = await loadSessionToken();

  if (!token || !payload.account) {
    return markQueued(payload, 'Sign in to sync workout progress.');
  }

  if (USE_MOCK_BACKEND) {
    return markSynced(payload);
  }

  await markQueued(payload, 'Waiting for server acknowledgment.');
  try {
    await pushPayload(payload, token);
    return markSynced(payload);
  } catch (error) {
    return markQueued(
      payload,
      error instanceof Error ? error.message : 'Workout sync failed.',
    );
  }
}

export function syncWorkoutData(
  payload: WorkoutSyncPayload,
): Promise<WorkoutSyncResult> {
  // Serialize uploads so an older response cannot clear a newer pending snapshot.
  const operation = syncQueue.then(() => syncWorkoutDataNow(payload));
  syncQueue = operation.catch(() => undefined);
  return operation;
}

export async function flushPendingWorkoutSync(
  accountId?: string,
): Promise<WorkoutSyncResult | null> {
  const pending = safeJsonParse<WorkoutSyncPayload>(
    await getSetting(pendingKey(accountId)),
  );

  if (!pending || pending.account?.id !== accountId) {
    return null;
  }

  return syncWorkoutData(pending);
}

export async function getWorkoutSyncStatus(
  accountId?: string,
): Promise<WorkoutSyncStatus> {
  const [lastSyncedAt, lastError, pendingPayload] = await Promise.all([
    getSetting(LAST_SYNCED_AT_KEY),
    getSetting(LAST_SYNC_ERROR_KEY),
    getSetting(pendingKey(accountId)),
  ]);

  return {
    lastSyncedAt,
    lastError,
    hasPendingPayload: pendingPayload != null,
  };
}

export async function getMockRemoteWorkoutSnapshot(): Promise<WorkoutSyncPayload | null> {
  return safeJsonParse<WorkoutSyncPayload>(
    await getSetting(MOCK_REMOTE_SYNC_KEY),
  );
}
