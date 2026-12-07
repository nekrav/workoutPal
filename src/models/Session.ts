export type SessionStatus = 'completed' | 'stopped';

export type SessionLog = {
  /** Optional repetitions entered during recovery. Duration is stored separately. */
  quantity?: number | null;
  id: string;
  exerciseId: string;
  exerciseName: string;
  plannedSeconds: number;
  actualSeconds: number;
  xp: number;
  /** Leaderboard points: 10 per minute of exercise. */
  score: number;
  status: SessionStatus;
  startedAt: string;
  completedAt: string;
  /** Local calendar date (YYYY-MM-DD) the session counts toward. */
  logDate: string;
};

export type NewSessionLog = Omit<SessionLog, 'id'>;

export type RecoveryPainLevel = 'none' | 'mild' | 'pain';
export type RecoveryEnergyLevel = 'better' | 'same' | 'tired';

export type RecoveryCheckIn = {
  quantity?: number | null;
  id: string;
  sessionId: string;
  exerciseId: string;
  painLevel: RecoveryPainLevel;
  energyLevel: RecoveryEnergyLevel;
  notes?: string | null;
  createdAt: string;
};

export type NewRecoveryCheckIn = Omit<RecoveryCheckIn, 'id' | 'createdAt'>;

export type DayActivity = {
  logDate: string;
  completedCount: number;
  xp: number;
  score: number;
  activeSeconds: number;
};
