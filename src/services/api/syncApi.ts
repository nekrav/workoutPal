import type {
  Account,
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
const LAST_SYNCED_AT_KEY = 'sync.lastSyncedAt';
const LAST_SYNC_ERROR_KEY = 'sync.lastError';
const MOCK_REMOTE_SYNC_KEY = 'sync.mockRemoteSnapshot';

export type WorkoutSyncPayload = {
  schemaVersion: 1;
  generatedAt: string;
  account: Pick<Account, 'id' | 'email' | 'displayName'> | null;
  profile: {
    dailyGoal: number;
    onboardingAssessment: OnboardingAssessment | null;
  };
  progress: {
    dayActivity: DayActivity[];
    recentSessions: SessionLog[];
    exerciseMastery: ExerciseMastery[];
    recoveryCheckIns: RecoveryCheckIn[];
  };
  plans: DailyWorkoutPlan[];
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
  generatedAt = new Date().toISOString(),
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
    plans: [...dailyPlans].sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
  };
}

async function markQueued(
  payload: WorkoutSyncPayload,
  reason: string,
): Promise<WorkoutSyncResult> {
  await Promise.all([
    setSetting(PENDING_SYNC_KEY, JSON.stringify(payload)),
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
    deleteSetting(PENDING_SYNC_KEY),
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
    throw new Error(`Sync failed with HTTP ${response.status}`);
  }
}

export async function syncWorkoutData(
  payload: WorkoutSyncPayload,
): Promise<WorkoutSyncResult> {
  const token = await loadSessionToken();

  if (!token || !payload.account) {
    return markQueued(payload, 'Sign in to sync workout progress.');
  }

  if (USE_MOCK_BACKEND) {
    return markSynced(payload);
  }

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

export async function flushPendingWorkoutSync(): Promise<WorkoutSyncResult | null> {
  const pending = safeJsonParse<WorkoutSyncPayload>(
    await getSetting(PENDING_SYNC_KEY),
  );

  if (!pending) {
    return null;
  }

  return syncWorkoutData(pending);
}

export async function getWorkoutSyncStatus(): Promise<WorkoutSyncStatus> {
  const [lastSyncedAt, lastError, pendingPayload] = await Promise.all([
    getSetting(LAST_SYNCED_AT_KEY),
    getSetting(LAST_SYNC_ERROR_KEY),
    getSetting(PENDING_SYNC_KEY),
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
