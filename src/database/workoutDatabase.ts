import SQLite, {SQLiteDatabase} from 'react-native-sqlite-storage';

import {bodyweightExercises} from '../data/bodyweightExercises';
import type {
  DailyWorkoutPlan,
  DayActivity,
  Exercise,
  ExerciseMastery,
  MuscleActivityCounts,
  MuscleGroup,
  NewDailyWorkoutPlan,
  NewExercise,
  NewRecoveryCheckIn,
  NewReminderPlan,
  NewSessionLog,
  NewWorkout,
  RecoveryCheckIn,
  ReminderPlan,
  SessionLog,
  Weekday,
  Workout,
} from '../models';
import {summarizeMuscleActivity} from '../services/dailyPlans';
import {enrichExerciseProgression} from '../services/exerciseProgression';

SQLite.enablePromise(true);

const DATABASE_NAME = 'repbreak.db';
const DATABASE_LOCATION = 'default';

let database: SQLiteDatabase | null = null;

const createId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

const nowIso = (): string => new Date().toISOString();

const encodeJson = (value: unknown): string => JSON.stringify(value ?? []);

const decodeJsonArray = <T>(value: string | null | undefined): T[] => {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

async function addColumnIfMissing(
  table: string,
  column: string,
  definition: string,
): Promise<void> {
  const db = await getDatabase();
  const [info] = await db.executeSql(`PRAGMA table_info(${table});`);

  for (let index = 0; index < info.rows.length; index += 1) {
    if (info.rows.item(index).name === column) {
      return;
    }
  }

  await db.executeSql(
    `ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`,
  );
}

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (!database) {
    database = await SQLite.openDatabase({
      name: DATABASE_NAME,
      location: DATABASE_LOCATION,
    });
  }

  return database;
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase();

  await db.executeSql('PRAGMA foreign_keys = ON;');

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      steps_json TEXT NOT NULL DEFAULT '[]',
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      muscle_groups_json TEXT NOT NULL DEFAULT '[]',
      equipment_json TEXT NOT NULL DEFAULT '[]',
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS workout_exercises (
      workout_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      exercise_order INTEGER NOT NULL DEFAULT 0,
      sets INTEGER,
      reps INTEGER,
      rest_seconds INTEGER,
      PRIMARY KEY (workout_id, exercise_id),
      FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE,
      FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS workout_schedule (
      id TEXT PRIMARY KEY NOT NULL,
      workout_id TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      scheduled_time TEXT NOT NULL,
      FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
    );
  `);

  await db.executeSql(`
    CREATE INDEX IF NOT EXISTS idx_workout_schedule_date_time
    ON workout_schedule(scheduled_date, scheduled_time);
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS session_logs (
      id TEXT PRIMARY KEY NOT NULL,
      exercise_id TEXT NOT NULL,
      exercise_name TEXT NOT NULL,
      planned_seconds INTEGER NOT NULL,
      actual_seconds INTEGER NOT NULL,
      xp INTEGER NOT NULL DEFAULT 0,
      score INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      started_at TEXT NOT NULL,
      completed_at TEXT NOT NULL,
      log_date TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE INDEX IF NOT EXISTS idx_session_logs_log_date
    ON session_logs(log_date);
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS exercise_mastery (
      exercise_id TEXT PRIMARY KEY NOT NULL,
      completed_count INTEGER NOT NULL DEFAULT 0,
      clean_streak INTEGER NOT NULL DEFAULT 0,
      best_seconds INTEGER NOT NULL DEFAULT 0,
      progression_ready INTEGER NOT NULL DEFAULT 0,
      last_completed_at TEXT
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS recovery_checkins (
      id TEXT PRIMARY KEY NOT NULL,
      session_id TEXT NOT NULL UNIQUE,
      exercise_id TEXT NOT NULL,
      pain_level TEXT NOT NULL,
      energy_level TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES session_logs(id) ON DELETE CASCADE
    );
  `);

  await db.executeSql(`
    CREATE INDEX IF NOT EXISTS idx_recovery_checkins_created_at
    ON recovery_checkins(created_at);
  `);

  await addColumnIfMissing('recovery_checkins', 'quantity', 'INTEGER');

  // Migration: `score` was added after the first release, so existing installs
  // have a session_logs table without it.
  await addColumnIfMissing(
    'session_logs',
    'score',
    'INTEGER NOT NULL DEFAULT 0',
  );

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS reminder_plans (
      id TEXT PRIMARY KEY NOT NULL,
      label TEXT NOT NULL,
      interval_minutes INTEGER NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      days_json TEXT NOT NULL DEFAULT '[]',
      mode TEXT NOT NULL DEFAULT 'random',
      exercise_id TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS daily_workout_plans (
      id TEXT PRIMARY KEY NOT NULL,
      date_key TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      reminder_interval_minutes INTEGER NOT NULL,
      recurrence TEXT NOT NULL DEFAULT 'once',
      notification_sound TEXT NOT NULL DEFAULT 'default',
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS daily_workout_plan_exercises (
      plan_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL,
      sets INTEGER NOT NULL DEFAULT 1,
      exercise_order INTEGER NOT NULL,
      PRIMARY KEY (plan_id, exercise_id),
      FOREIGN KEY (plan_id) REFERENCES daily_workout_plans(id) ON DELETE CASCADE,
      FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
    );
  `);

  const ensureColumn = async (
    table: string,
    column: string,
    definition: string,
  ) => {
    const [columns] = await db.executeSql(`PRAGMA table_info(${table});`);
    const exists = Array.from({length: columns.rows.length}, (_, index) =>
      String(columns.rows.item(index).name),
    ).includes(column);
    if (!exists) {
      await db.executeSql(
        `ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`,
      );
    }
  };

  // NULL preserves legacy random-library/single-exercise behavior.
  await addColumnIfMissing('reminder_plans', 'exercise_ids_json', 'TEXT');

  await ensureColumn(
    'daily_workout_plans',
    'recurrence',
    "TEXT NOT NULL DEFAULT 'once'",
  );
  await ensureColumn(
    'daily_workout_plans',
    'notification_sound',
    "TEXT NOT NULL DEFAULT 'default'",
  );
  await ensureColumn(
    'daily_workout_plan_exercises',
    'sets',
    'INTEGER NOT NULL DEFAULT 1',
  );

  await db.executeSql(`
    CREATE INDEX IF NOT EXISTS idx_daily_workout_plans_date
    ON daily_workout_plans(date_key);
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // Local mirror of accounts. Stands in for the siteclinch.com/demos/repbreak user store
  // while the backend is mocked; swapping to the real API leaves this unused.
  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      token TEXT,
      created_at TEXT NOT NULL
    );
  `);

  await db.executeSql(
    'CREATE INDEX IF NOT EXISTS idx_users_token ON users(token);',
  );
}

export async function createExercise(exercise: NewExercise): Promise<Exercise> {
  const timestamp = nowIso();
  const createdExercise: Exercise = {
    ...exercise,
    id: createId('exercise'),
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await insertOrReplaceExercise(createdExercise);

  return createdExercise;
}

async function insertOrReplaceExercise(exercise: Exercise): Promise<void> {
  const db = await getDatabase();

  await db.executeSql(
    `INSERT OR REPLACE INTO exercises (
      id,
      name,
      description,
      steps_json,
      duration_minutes,
      muscle_groups_json,
      equipment_json,
      notes,
      created_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      exercise.id,
      exercise.name,
      exercise.description,
      encodeJson(exercise.steps),
      exercise.durationMinutes,
      encodeJson(exercise.muscleGroups),
      encodeJson(exercise.equipment),
      exercise.notes ?? null,
      exercise.createdAt,
      exercise.updatedAt,
    ],
  );
}

export async function seedBodyweightExerciseLibrary(): Promise<void> {
  const timestamp = nowIso();

  for (const exercise of bodyweightExercises) {
    await insertOrReplaceExercise({
      ...exercise,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  await mergeDuplicateSeedExercises();
}

async function mergeDuplicateSeedExercises(): Promise<void> {
  const db = await getDatabase();

  for (const exercise of bodyweightExercises) {
    await db.executeSql(
      `UPDATE workout_exercises
       SET exercise_id = ?
       WHERE exercise_id IN (
         SELECT id FROM exercises WHERE name = ? AND id != ?
       );`,
      [exercise.id, exercise.name, exercise.id],
    );
    await db.executeSql('DELETE FROM exercises WHERE name = ? AND id != ?;', [
      exercise.name,
      exercise.id,
    ]);
  }
}

export async function createWorkout(workout: NewWorkout): Promise<string> {
  const db = await getDatabase();
  const workoutId = createId('workout');
  const timestamp = nowIso();

  await db.transaction(tx => {
    tx.executeSql(
      `INSERT INTO workouts (
        id,
        name,
        description,
        duration_minutes,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?);`,
      [
        workoutId,
        workout.name,
        workout.description,
        workout.durationMinutes,
        timestamp,
        timestamp,
      ],
    );

    workout.exercises.forEach(item => {
      tx.executeSql(
        `INSERT INTO workout_exercises (
          workout_id,
          exercise_id,
          exercise_order,
          sets,
          reps,
          rest_seconds
        ) VALUES (?, ?, ?, ?, ?, ?);`,
        [
          workoutId,
          item.exerciseId,
          item.order,
          item.sets ?? null,
          item.reps ?? null,
          item.restSeconds ?? null,
        ],
      );
    });

    workout.schedule.forEach(item => {
      tx.executeSql(
        `INSERT INTO workout_schedule (
          id,
          workout_id,
          scheduled_date,
          scheduled_time
        ) VALUES (?, ?, ?, ?);`,
        [
          createId('schedule'),
          workoutId,
          item.scheduledDate,
          item.scheduledTime,
        ],
      );
    });
  });

  return workoutId;
}

export async function getWorkoutCount(): Promise<number> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT COUNT(*) AS count FROM workouts;',
  );
  return Number(result.rows.item(0).count);
}

export async function seedInitialWorkoutData(): Promise<void> {
  await seedBodyweightExerciseLibrary();

  const existingWorkoutCount = await getWorkoutCount();

  if (existingWorkoutCount > 0) {
    await ensureStarterWorkoutExerciseLinks();
    return;
  }

  await createWorkout({
    name: 'Starter Full-Body Workout',
    description:
      'A simple desk-break workout for building work-from-home consistency.',
    durationMinutes: 30,
    exercises: [
      {
        exerciseId: 'exercise_bodyweight_push_up',
        order: 1,
        sets: 3,
        reps: 10,
        restSeconds: 60,
      },
      {
        exerciseId: 'exercise_bodyweight_bodyweight_squat',
        order: 2,
        sets: 3,
        reps: 12,
        restSeconds: 60,
      },
    ],
    schedule: [
      {scheduledDate: '2026-05-06', scheduledTime: '08:00'},
      {scheduledDate: '2026-05-08', scheduledTime: '08:00'},
    ],
  });
}

async function ensureStarterWorkoutExerciseLinks(): Promise<void> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    "SELECT id FROM workouts WHERE name = 'Starter Full-Body Workout' LIMIT 1;",
  );

  if (result.rows.length === 0) {
    return;
  }

  const workoutId = String(result.rows.item(0).id);
  const [linkResult] = await db.executeSql(
    'SELECT COUNT(*) AS count FROM workout_exercises WHERE workout_id = ?;',
    [workoutId],
  );

  if (Number(linkResult.rows.item(0).count) > 0) {
    return;
  }

  await db.executeSql(
    `INSERT OR IGNORE INTO workout_exercises (
      workout_id,
      exercise_id,
      exercise_order,
      sets,
      reps,
      rest_seconds
    ) VALUES (?, ?, ?, ?, ?, ?);`,
    [workoutId, 'exercise_bodyweight_push_up', 1, 3, 10, 60],
  );
  await db.executeSql(
    `INSERT OR IGNORE INTO workout_exercises (
      workout_id,
      exercise_id,
      exercise_order,
      sets,
      reps,
      rest_seconds
    ) VALUES (?, ?, ?, ?, ?, ?);`,
    [workoutId, 'exercise_bodyweight_bodyweight_squat', 2, 3, 12, 60],
  );
}

const rowToExercise = (row: Record<string, unknown>): Exercise =>
  enrichExerciseProgression({
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ''),
    steps: decodeJsonArray<string>(row.steps_json as string),
    durationMinutes: Number(row.duration_minutes ?? 0),
    muscleGroups: decodeJsonArray<MuscleGroup>(
      row.muscle_groups_json as string,
    ),
    equipment: decodeJsonArray<string>(row.equipment_json as string),
    notes: row.notes ? String(row.notes) : undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  });

export async function getExercises(): Promise<Exercise[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM exercises ORDER BY name COLLATE NOCASE;',
  );
  const exercises: Exercise[] = [];

  for (let index = 0; index < result.rows.length; index += 1) {
    exercises.push(rowToExercise(result.rows.item(index)));
  }

  return exercises;
}

export async function getWorkouts(): Promise<Workout[]> {
  const db = await getDatabase();
  const [workoutResult] = await db.executeSql(
    'SELECT * FROM workouts ORDER BY created_at DESC;',
  );
  const workouts: Workout[] = [];

  for (let index = 0; index < workoutResult.rows.length; index += 1) {
    const workoutRow = workoutResult.rows.item(index);
    const workoutId = String(workoutRow.id);
    const [exerciseResult] = await db.executeSql(
      `SELECT
        exercises.*,
        workout_exercises.exercise_order,
        workout_exercises.sets,
        workout_exercises.reps,
        workout_exercises.rest_seconds
      FROM workout_exercises
      INNER JOIN exercises ON exercises.id = workout_exercises.exercise_id
      WHERE workout_exercises.workout_id = ?
      ORDER BY workout_exercises.exercise_order ASC;`,
      [workoutId],
    );
    const [scheduleResult] = await db.executeSql(
      `SELECT * FROM workout_schedule
       WHERE workout_id = ?
       ORDER BY scheduled_date ASC, scheduled_time ASC;`,
      [workoutId],
    );

    const exercises = [];
    for (
      let itemIndex = 0;
      itemIndex < exerciseResult.rows.length;
      itemIndex += 1
    ) {
      const item = exerciseResult.rows.item(itemIndex);
      exercises.push({
        exercise: rowToExercise(item),
        order: Number(item.exercise_order ?? itemIndex + 1),
        sets: item.sets == null ? undefined : Number(item.sets),
        reps: item.reps == null ? undefined : Number(item.reps),
        restSeconds:
          item.rest_seconds == null ? undefined : Number(item.rest_seconds),
      });
    }

    const schedule = [];
    for (
      let itemIndex = 0;
      itemIndex < scheduleResult.rows.length;
      itemIndex += 1
    ) {
      const item = scheduleResult.rows.item(itemIndex);
      schedule.push({
        id: String(item.id),
        workoutId: String(item.workout_id),
        scheduledDate: String(item.scheduled_date),
        scheduledTime: String(item.scheduled_time),
      });
    }

    workouts.push({
      id: workoutId,
      name: String(workoutRow.name),
      description: String(workoutRow.description ?? ''),
      durationMinutes: Number(workoutRow.duration_minutes ?? 0),
      exercises,
      scheduledDates: schedule.map(item => item.scheduledDate),
      scheduledTimes: schedule.map(item => item.scheduledTime),
      schedule,
      createdAt: String(workoutRow.created_at),
      updatedAt: String(workoutRow.updated_at),
    });
  }

  return workouts;
}

export async function getDatabaseSummary(): Promise<{
  exerciseCount: number;
  workoutCount: number;
  scheduleCount: number;
  muscleGroupCount: number;
  firstWorkoutName?: string;
}> {
  const db = await getDatabase();
  const [exerciseResult] = await db.executeSql(
    'SELECT COUNT(*) AS count FROM exercises;',
  );
  const [workoutResult] = await db.executeSql(
    'SELECT COUNT(*) AS count FROM workouts;',
  );
  const [scheduleResult] = await db.executeSql(
    'SELECT COUNT(*) AS count FROM workout_schedule;',
  );
  const [firstWorkoutResult] = await db.executeSql(
    'SELECT name FROM workouts ORDER BY created_at ASC LIMIT 1;',
  );
  const exercises = await getExercises();
  const muscleGroups = new Set(
    exercises.flatMap(exercise => exercise.muscleGroups),
  );

  return {
    exerciseCount: Number(exerciseResult.rows.item(0).count),
    workoutCount: Number(workoutResult.rows.item(0).count),
    scheduleCount: Number(scheduleResult.rows.item(0).count),
    muscleGroupCount: muscleGroups.size,
    firstWorkoutName:
      firstWorkoutResult.rows.length > 0
        ? String(firstWorkoutResult.rows.item(0).name)
        : undefined,
  };
}

const rowToSessionLog = (row: Record<string, unknown>): SessionLog => ({
  id: String(row.id),
  exerciseId: String(row.exercise_id),
  exerciseName: String(row.exercise_name),
  ...(row.quantity != null ? {quantity: Number(row.quantity)} : {}),
  plannedSeconds: Number(row.planned_seconds ?? 0),
  actualSeconds: Number(row.actual_seconds ?? 0),
  xp: Number(row.xp ?? 0),
  score: Number(row.score ?? 0),
  status: row.status === 'completed' ? 'completed' : 'stopped',
  startedAt: String(row.started_at),
  completedAt: String(row.completed_at),
  logDate: String(row.log_date),
});

export async function logSession(entry: NewSessionLog): Promise<SessionLog> {
  const db = await getDatabase();
  const session: SessionLog = {...entry, id: createId('session')};

  await db.executeSql(
    `INSERT INTO session_logs (
      id,
      exercise_id,
      exercise_name,
      planned_seconds,
      actual_seconds,
      xp,
      score,
      status,
      started_at,
      completed_at,
      log_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      session.id,
      session.exerciseId,
      session.exerciseName,
      session.plannedSeconds,
      session.actualSeconds,
      session.xp,
      session.score,
      session.status,
      session.startedAt,
      session.completedAt,
      session.logDate,
    ],
  );

  return session;
}

/**
 * Add XP to an already-logged session (used by the rewarded "double XP" bonus).
 * Adjusting the row keeps every derived total — lifetime XP, per-day activity —
 * consistent, since they all sum `session_logs.xp`.
 */
export async function incrementSessionXp(
  sessionId: string,
  deltaXp: number,
): Promise<void> {
  const db = await getDatabase();
  await db.executeSql('UPDATE session_logs SET xp = xp + ? WHERE id = ?;', [
    deltaXp,
    sessionId,
  ]);
}

const rowToExerciseMastery = (
  row: Record<string, unknown>,
): ExerciseMastery => ({
  exerciseId: String(row.exercise_id),
  completedCount: Number(row.completed_count ?? 0),
  cleanStreak: Number(row.clean_streak ?? 0),
  bestSeconds: Number(row.best_seconds ?? 0),
  progressionReady: Number(row.progression_ready ?? 0) === 1,
  lastCompletedAt: row.last_completed_at ? String(row.last_completed_at) : null,
});

export async function getExerciseMastery(): Promise<ExerciseMastery[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM exercise_mastery ORDER BY last_completed_at DESC;',
  );
  const mastery: ExerciseMastery[] = [];
  for (let index = 0; index < result.rows.length; index += 1) {
    mastery.push(rowToExerciseMastery(result.rows.item(index)));
  }
  return mastery;
}

export async function recordExerciseMastery(input: {
  exerciseId: string;
  actualSeconds: number;
  completedAt: string;
  clean?: boolean;
}): Promise<ExerciseMastery> {
  const db = await getDatabase();
  const clean = input.clean ?? true;
  const [existingResult] = await db.executeSql(
    'SELECT * FROM exercise_mastery WHERE exercise_id = ? LIMIT 1;',
    [input.exerciseId],
  );
  const existing =
    existingResult.rows.length > 0
      ? rowToExerciseMastery(existingResult.rows.item(0))
      : null;
  const completedCount = (existing?.completedCount ?? 0) + 1;
  const cleanStreak = clean ? (existing?.cleanStreak ?? 0) + 1 : 0;
  const bestSeconds = Math.max(existing?.bestSeconds ?? 0, input.actualSeconds);
  const progressionReady = cleanStreak >= 3 && completedCount >= 3;
  const mastery: ExerciseMastery = {
    exerciseId: input.exerciseId,
    completedCount,
    cleanStreak,
    bestSeconds,
    progressionReady,
    lastCompletedAt: input.completedAt,
  };

  await db.executeSql(
    `INSERT OR REPLACE INTO exercise_mastery (
      exercise_id,
      completed_count,
      clean_streak,
      best_seconds,
      progression_ready,
      last_completed_at
    ) VALUES (?, ?, ?, ?, ?, ?);`,
    [
      mastery.exerciseId,
      mastery.completedCount,
      mastery.cleanStreak,
      mastery.bestSeconds,
      mastery.progressionReady ? 1 : 0,
      mastery.lastCompletedAt,
    ],
  );

  return mastery;
}

export async function getCompletedSessionsForDate(
  dateKey: string,
): Promise<SessionLog[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    `SELECT session_logs.*, recovery_checkins.quantity FROM session_logs
    LEFT JOIN recovery_checkins ON recovery_checkins.session_id = session_logs.id
    WHERE session_logs.status = 'completed' AND session_logs.log_date = ?
    ORDER BY session_logs.completed_at DESC;`,
    [dateKey],
  );
  const sessions: SessionLog[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    sessions.push(rowToSessionLog(result.rows.item(i)));
  }
  return sessions;
}

export async function getRecentSessions(limit = 20): Promise<SessionLog[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    `SELECT session_logs.*, recovery_checkins.quantity FROM session_logs
     LEFT JOIN recovery_checkins ON recovery_checkins.session_id = session_logs.id
     ORDER BY session_logs.completed_at DESC LIMIT ?;`,
    [limit],
  );
  const sessions: SessionLog[] = [];

  for (let index = 0; index < result.rows.length; index += 1) {
    sessions.push(rowToSessionLog(result.rows.item(index)));
  }

  return sessions;
}

const rowToRecoveryCheckIn = (
  row: Record<string, unknown>,
): RecoveryCheckIn => ({
  id: String(row.id),
  ...(row.quantity != null ? {quantity: Number(row.quantity)} : {}),
  sessionId: String(row.session_id),
  exerciseId: String(row.exercise_id),
  painLevel:
    row.pain_level === 'pain'
      ? 'pain'
      : row.pain_level === 'mild'
      ? 'mild'
      : 'none',
  energyLevel:
    row.energy_level === 'tired'
      ? 'tired'
      : row.energy_level === 'better'
      ? 'better'
      : 'same',
  notes: row.notes ? String(row.notes) : null,
  createdAt: String(row.created_at),
});

export async function saveRecoveryCheckIn(
  input: NewRecoveryCheckIn,
): Promise<RecoveryCheckIn> {
  const db = await getDatabase();
  if (
    input.quantity != null &&
    (!Number.isInteger(input.quantity) ||
      input.quantity < 0 ||
      input.quantity > 1000000)
  ) {
    throw new Error('Enter a whole number of reps from 0 to 1000000.');
  }
  const checkIn: RecoveryCheckIn = {
    ...input,
    id: createId('recovery'),
    createdAt: nowIso(),
  };
  await db.executeSql(
    `INSERT OR REPLACE INTO recovery_checkins (
      id,
      session_id,
      exercise_id,
      pain_level,
      energy_level,
      notes,
      created_at,
      quantity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      checkIn.id,
      checkIn.sessionId,
      checkIn.exerciseId,
      checkIn.painLevel,
      checkIn.energyLevel,
      checkIn.notes ?? null,
      checkIn.createdAt,
      checkIn.quantity ?? null,
    ],
  );
  return checkIn;
}

export async function getRecentRecoveryCheckIns(
  limit = 20,
): Promise<RecoveryCheckIn[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM recovery_checkins ORDER BY created_at DESC LIMIT ?;',
    [limit],
  );
  const checkIns: RecoveryCheckIn[] = [];
  for (let index = 0; index < result.rows.length; index += 1) {
    checkIns.push(rowToRecoveryCheckIn(result.rows.item(index)));
  }
  return checkIns;
}

export async function getDayActivity(): Promise<DayActivity[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    `SELECT
      log_date,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
      SUM(xp) AS xp,
      SUM(score) AS score,
      SUM(actual_seconds) AS active_seconds
    FROM session_logs
    GROUP BY log_date
    ORDER BY log_date ASC;`,
  );
  const activity: DayActivity[] = [];

  for (let index = 0; index < result.rows.length; index += 1) {
    const row = result.rows.item(index);
    activity.push({
      logDate: String(row.log_date),
      completedCount: Number(row.completed_count ?? 0),
      xp: Number(row.xp ?? 0),
      score: Number(row.score ?? 0),
      activeSeconds: Number(row.active_seconds ?? 0),
    });
  }

  return activity;
}

export async function getTotalXp(): Promise<number> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT COALESCE(SUM(xp), 0) AS total FROM session_logs;',
  );
  return Number(result.rows.item(0).total);
}

export async function getTotalScore(): Promise<number> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT COALESCE(SUM(score), 0) AS total FROM session_logs;',
  );
  return Number(result.rows.item(0).total);
}

const rowToReminderPlan = (row: Record<string, unknown>): ReminderPlan => ({
  id: String(row.id),
  label: String(row.label),
  intervalMinutes: Number(row.interval_minutes ?? 60),
  startTime: String(row.start_time),
  endTime: String(row.end_time),
  days: decodeJsonArray<Weekday>(row.days_json as string),
  mode:
    row.mode === 'ordered'
      ? 'ordered'
      : row.mode === 'exercise'
      ? 'exercise'
      : 'random',
  exerciseId: row.exercise_id ? String(row.exercise_id) : undefined,
  exerciseIds:
    row.exercise_ids_json == null
      ? undefined
      : [
          ...new Set(
            decodeJsonArray<unknown>(row.exercise_ids_json as string).filter(
              (id): id is string => typeof id === 'string' && id.length > 0,
            ),
          ),
        ],
  enabled: Number(row.enabled ?? 1) === 1,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

export async function saveReminderPlan(
  plan: NewReminderPlan & {id?: string},
): Promise<ReminderPlan> {
  const db = await getDatabase();
  const timestamp = nowIso();
  const [existing] = await db.executeSql(
    'SELECT created_at FROM reminder_plans WHERE id = ? LIMIT 1;',
    [plan.id ?? ''],
  );
  const saved: ReminderPlan = {
    ...plan,
    id: plan.id ?? createId('reminder'),
    createdAt:
      existing.rows.length > 0
        ? String(existing.rows.item(0).created_at)
        : timestamp,
    updatedAt: timestamp,
  };

  await db.executeSql(
    `INSERT OR REPLACE INTO reminder_plans (
      id,
      label,
      interval_minutes,
      start_time,
      end_time,
      days_json,
      mode,
      exercise_id,
      exercise_ids_json,
      enabled,
      created_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      saved.id,
      saved.label,
      saved.intervalMinutes,
      saved.startTime,
      saved.endTime,
      encodeJson(saved.days),
      saved.mode,
      saved.exerciseId ?? null,
      saved.exerciseIds === undefined ? null : encodeJson(saved.exerciseIds),
      saved.enabled ? 1 : 0,
      saved.createdAt,
      saved.updatedAt,
    ],
  );

  return saved;
}

export async function getReminderPlans(): Promise<ReminderPlan[]> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM reminder_plans ORDER BY created_at ASC;',
  );
  const plans: ReminderPlan[] = [];

  for (let index = 0; index < result.rows.length; index += 1) {
    plans.push(rowToReminderPlan(result.rows.item(index)));
  }

  return plans;
}

export async function setReminderPlanEnabled(
  id: string,
  enabled: boolean,
): Promise<void> {
  const db = await getDatabase();
  await db.executeSql(
    'UPDATE reminder_plans SET enabled = ?, updated_at = ? WHERE id = ?;',
    [enabled ? 1 : 0, nowIso(), id],
  );
}

export async function deleteReminderPlan(id: string): Promise<void> {
  const db = await getDatabase();
  await db.executeSql('DELETE FROM reminder_plans WHERE id = ?;', [id]);
}

const rowToDailyWorkoutPlan = async (
  row: Record<string, unknown>,
): Promise<DailyWorkoutPlan> => {
  const db = await getDatabase();
  const id = String(row.id);
  const [exerciseResult] = await db.executeSql(
    `SELECT exercise_id, duration_seconds, sets, exercise_order
     FROM daily_workout_plan_exercises
     WHERE plan_id = ?
     ORDER BY exercise_order ASC;`,
    [id],
  );
  const exercises = [];

  for (let index = 0; index < exerciseResult.rows.length; index += 1) {
    const item = exerciseResult.rows.item(index);
    exercises.push({
      exerciseId: String(item.exercise_id),
      durationSeconds: Number(item.duration_seconds),
      sets: Math.max(1, Number(item.sets ?? 1)),
      order: Number(item.exercise_order),
    });
  }

  return {
    id,
    dateKey: String(row.date_key),
    label: String(row.label),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    reminderIntervalMinutes: Number(row.reminder_interval_minutes),
    recurrence: row.recurrence === 'daily' ? 'daily' : 'once',
    notificationSound:
      row.notification_sound === 'silent' ? 'silent' : 'default',
    enabled: Number(row.enabled ?? 1) === 1,
    exercises,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
};

/** Saves one complete day plan. A date can have only one plan, so saving replaces that date. */
export async function saveDailyWorkoutPlan(
  plan: NewDailyWorkoutPlan & {id?: string},
): Promise<DailyWorkoutPlan> {
  const db = await getDatabase();
  const [existingResult] = await db.executeSql(
    'SELECT id, created_at FROM daily_workout_plans WHERE date_key = ? LIMIT 1;',
    [plan.dateKey],
  );
  const existing =
    existingResult.rows.length > 0 ? existingResult.rows.item(0) : null;
  const timestamp = nowIso();
  const saved: DailyWorkoutPlan = {
    ...plan,
    recurrence: plan.recurrence ?? 'once',
    notificationSound: plan.notificationSound ?? 'default',
    id: plan.id ?? (existing ? String(existing.id) : createId('daily_plan')),
    createdAt: existing ? String(existing.created_at) : timestamp,
    updatedAt: timestamp,
    exercises: [...plan.exercises]
      .sort((a, b) => a.order - b.order)
      .map((item, index) => ({
        exerciseId: item.exerciseId,
        durationSeconds: Math.max(30, Math.round(item.durationSeconds)),
        sets: Math.max(1, Math.min(20, Math.round(item.sets ?? 1))),
        order: index,
      })),
  };

  await db.transaction(tx => {
    tx.executeSql(
      `INSERT OR REPLACE INTO daily_workout_plans (
        id, date_key, label, start_time, end_time,
        reminder_interval_minutes, recurrence, notification_sound,
        enabled, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        saved.id,
        saved.dateKey,
        saved.label,
        saved.startTime,
        saved.endTime,
        saved.reminderIntervalMinutes,
        saved.recurrence ?? 'once',
        saved.notificationSound ?? 'default',
        saved.enabled ? 1 : 0,
        saved.createdAt,
        saved.updatedAt,
      ],
    );
    tx.executeSql(
      'DELETE FROM daily_workout_plan_exercises WHERE plan_id = ?;',
      [saved.id],
    );
    saved.exercises.forEach(item => {
      tx.executeSql(
        `INSERT INTO daily_workout_plan_exercises (
          plan_id, exercise_id, duration_seconds, exercise_order, sets
        ) VALUES (?, ?, ?, ?, ?);`,
        [
          saved.id,
          item.exerciseId,
          item.durationSeconds,
          item.order,
          item.sets ?? 1,
        ],
      );
    });
  });

  return saved;
}

export async function getDailyWorkoutPlans(
  dateKey?: string,
): Promise<DailyWorkoutPlan[]> {
  const db = await getDatabase();
  const [result] = dateKey
    ? await db.executeSql(
        'SELECT * FROM daily_workout_plans WHERE date_key = ? ORDER BY date_key ASC;',
        [dateKey],
      )
    : await db.executeSql(
        'SELECT * FROM daily_workout_plans ORDER BY date_key ASC;',
      );
  const plans: DailyWorkoutPlan[] = [];

  for (let index = 0; index < result.rows.length; index += 1) {
    plans.push(await rowToDailyWorkoutPlan(result.rows.item(index)));
  }

  return plans;
}

export async function deleteDailyWorkoutPlan(id: string): Promise<void> {
  const db = await getDatabase();
  await db.executeSql('DELETE FROM daily_workout_plans WHERE id = ?;', [id]);
}

/** Completed-session counts for every muscle region, optionally limited to one local date. */
export async function getMuscleActivityCounts(
  dateKey?: string,
): Promise<MuscleActivityCounts> {
  const db = await getDatabase();
  const [result] = dateKey
    ? await db.executeSql(
        `SELECT exercises.muscle_groups_json
         FROM session_logs
         LEFT JOIN exercises ON exercises.id = session_logs.exercise_id
         WHERE session_logs.status = 'completed' AND session_logs.log_date = ?;`,
        [dateKey],
      )
    : await db.executeSql(
        `SELECT exercises.muscle_groups_json
         FROM session_logs
         LEFT JOIN exercises ON exercises.id = session_logs.exercise_id
         WHERE session_logs.status = 'completed';`,
      );
  const sessions: Array<{muscleGroups: MuscleGroup[]}> = [];

  for (let index = 0; index < result.rows.length; index += 1) {
    const row = result.rows.item(index);
    sessions.push({
      muscleGroups: decodeJsonArray<MuscleGroup>(row.muscle_groups_json),
    });
  }

  return summarizeMuscleActivity(sessions);
}

export async function getWeeklyFocusSettings(): Promise<
  Array<{weekStart: string; muscleGroups: import('../models').MuscleGroup[]}>
> {
  const {parseWeeklyFocus} =
    require('../services/musclePlanning') as typeof import('../services/musclePlanning');
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT key, value FROM app_settings WHERE key LIKE ? ORDER BY key;',
    ['weeklyMuscleFocus.v1.%'],
  );
  const weeks: Array<{
    weekStart: string;
    muscleGroups: import('../models').MuscleGroup[];
  }> = [];
  for (let i = 0; i < result.rows.length; i++) {
    const row = result.rows.item(i);
    const match = /^weeklyMuscleFocus\.v1\.(\d{4}-\d{2}-\d{2})$/.exec(
      String(row.key),
    );
    if (match) {
      weeks.push({
        weekStart: match[1],
        muscleGroups: parseWeeklyFocus(String(row.value)),
      });
    }
  }
  return weeks;
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT value FROM app_settings WHERE key = ?;',
    [key],
  );

  return result.rows.length > 0 ? String(result.rows.item(0).value) : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.executeSql(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);',
    [key, value],
  );
}

export async function deleteSetting(key: string): Promise<void> {
  const db = await getDatabase();
  await db.executeSql('DELETE FROM app_settings WHERE key = ?;', [key]);
}

/**
 * Local account row. Fields mirror what the siteclinch.com/demos/repbreak user store would
 * hold; the mock auth backend reads and writes these.
 */
export type UserRecord = {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  token: string | null;
  createdAt: string;
};

const rowToUserRecord = (row: Record<string, unknown>): UserRecord => ({
  id: String(row.id),
  email: String(row.email),
  passwordHash: String(row.password_hash),
  displayName: String(row.display_name),
  token: row.token ? String(row.token) : null,
  createdAt: String(row.created_at),
});

export async function insertUser(record: UserRecord): Promise<void> {
  const db = await getDatabase();
  await db.executeSql(
    `INSERT INTO users (
      id,
      email,
      password_hash,
      display_name,
      token,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?);`,
    [
      record.id,
      record.email,
      record.passwordHash,
      record.displayName,
      record.token,
      record.createdAt,
    ],
  );
}

export async function findUserByEmail(
  email: string,
): Promise<UserRecord | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM users WHERE email = ? LIMIT 1;',
    [email],
  );
  return result.rows.length > 0 ? rowToUserRecord(result.rows.item(0)) : null;
}

export async function findUserByToken(
  token: string,
): Promise<UserRecord | null> {
  const db = await getDatabase();
  const [result] = await db.executeSql(
    'SELECT * FROM users WHERE token = ? LIMIT 1;',
    [token],
  );
  return result.rows.length > 0 ? rowToUserRecord(result.rows.item(0)) : null;
}

export async function setUserToken(
  id: string,
  token: string | null,
): Promise<void> {
  const db = await getDatabase();
  await db.executeSql('UPDATE users SET token = ? WHERE id = ?;', [token, id]);
}
