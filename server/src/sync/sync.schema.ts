import { BadRequestException } from '@nestjs/common';
import Joi from 'joi';
import { MUSCLE_GROUPS } from '../common/domain/types';
import { SyncPayload } from './sync.types';

const id = Joi.string().min(1).max(128);
const integer = Joi.number().integer().min(0).max(2147483647);
const timestamp = Joi.string().isoDate();
const day = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => {
    const date = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
      ? value
      : helpers.error('any.invalid');
  });
const time = Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/);
const strings = Joi.array().items(Joi.string().max(1000)).max(100);
const muscles = Joi.array()
  .items(Joi.string().valid(...MUSCLE_GROUPS))
  .unique()
  .max(MUSCLE_GROUPS.length);
const weekdays = Joi.array()
  .items(Joi.number().integer().min(0).max(6))
  .unique()
  .max(7);
const level = Joi.string().valid('beginner', 'intermediate', 'advanced');
const recordDates = {
  id: id.required(),
  createdAt: timestamp.required(),
  updatedAt: timestamp.required(),
};
const assessment = Joi.object({
  goal: Joi.string()
    .valid(
      'lose_weight',
      'build_strength',
      'desk_mobility',
      'reduce_back_pain',
      'general_fitness',
    )
    .required(),
  level: level.required(),
  timeAvailability: Joi.number().valid(2, 5, 10, 20).required(),
  equipment: Joi.array()
    .items(Joi.string().valid('none', 'dumbbells', 'bands', 'pull_up_bar'))
    .unique()
    .max(4)
    .required(),
  limitations: Joi.array()
    .items(Joi.string().valid('knees', 'lower_back', 'shoulders', 'wrists'))
    .unique()
    .max(4)
    .required(),
  workoutDays: weekdays.required(),
  reminderTime: time.required(),
  completedAt: timestamp.required(),
});
const session = Joi.object({
  quantity: integer.max(1000000).allow(null),
  id: id.required(),
  exerciseId: id.required(),
  exerciseName: Joi.string().max(200).required(),
  plannedSeconds: integer.max(86400).required(),
  actualSeconds: integer.max(86400).required(),
  xp: integer.required(),
  score: integer.required(),
  status: Joi.string().valid('completed', 'stopped').required(),
  startedAt: timestamp.required(),
  completedAt: timestamp.required(),
  logDate: day.required(),
}).custom((value, helpers) =>
  Date.parse(value.completedAt) >= Date.parse(value.startedAt) &&
  value.actualSeconds <=
    Math.ceil(
      (Date.parse(value.completedAt) - Date.parse(value.startedAt)) / 1000,
    ) +
      5
    ? value
    : helpers.error('any.invalid'),
);
const plan = Joi.object({
  ...recordDates,
  dateKey: day.required(),
  label: Joi.string().max(200).required(),
  startTime: time.required(),
  endTime: time.required(),
  reminderIntervalMinutes: integer.min(1).max(1440).required(),
  recurrence: Joi.string().valid('once', 'daily'),
  notificationSound: Joi.string().valid('default', 'silent'),
  enabled: Joi.boolean().required(),
  exercises: Joi.array()
    .items(
      Joi.object({
        exerciseId: id.required(),
        durationSeconds: integer.min(1).max(86400).required(),
        sets: integer.min(1).max(100),
        order: integer.required(),
      }),
    )
    .unique('exerciseId')
    .max(500)
    .required(),
});
export const reminderSchema = Joi.object({
  ...recordDates,
  label: Joi.string().max(120).required(),
  intervalMinutes: integer.min(1).max(1440).required(),
  startTime: time.required(),
  endTime: time.required(),
  days: weekdays.required(),
  mode: Joi.string().valid('random', 'ordered', 'exercise').required(),
  exerciseId: id,
  exerciseIds: Joi.array().items(id).unique().max(500),
  enabled: Joi.boolean().required(),
}).custom((v, h) =>
  (v.mode === 'exercise' && !v.exerciseId) ||
  (v.mode === 'ordered' && !v.exerciseIds?.length)
    ? h.error('any.invalid')
    : v,
);
const exercise = Joi.object({
  ...recordDates,
  name: Joi.string().max(200).required(),
  description: Joi.string().allow('').max(10000).required(),
  steps: strings.required(),
  durationMinutes: Joi.number().min(0).max(1440).required(),
  muscleGroups: muscles.required(),
  equipment: strings,
  notes: Joi.string().allow('', null).max(10000),
  difficultyLevel: level,
  regressionId: id,
  progressionId: id,
  contraindications: strings,
});
export const workoutSyncSchema = Joi.object({
  schemaVersion: Joi.number().valid(1).required(),
  generatedAt: timestamp.required(),
  account: Joi.object({
    id: id.required(),
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .max(320)
      .required(),
    displayName: Joi.string().max(120).required(),
  }).required(),
  profile: Joi.object({
    dailyGoal: integer.min(1).max(100).required(),
    onboardingAssessment: assessment.allow(null).required(),
    themeMode: Joi.string().valid('light', 'dark'),
    weeklyMuscleFocus: Joi.array()
      .items(
        Joi.object({
          weekStart: day.required(),
          muscleGroups: muscles.required(),
        }),
      )
      .unique('weekStart')
      .max(1000),
  }).required(),
  progress: Joi.object({
    dayActivity: Joi.array()
      .items(
        Joi.object({
          logDate: day.required(),
          completedCount: integer.required(),
          xp: integer.required(),
          score: integer.required(),
          activeSeconds: integer.required(),
        }),
      )
      .unique('logDate')
      .max(10000)
      .required(),
    recentSessions: Joi.array()
      .items(session)
      .unique('id')
      .max(10000)
      .required(),
    exerciseMastery: Joi.array()
      .items(
        Joi.object({
          exerciseId: id.required(),
          completedCount: integer.required(),
          cleanStreak: integer.required(),
          bestSeconds: integer.max(86400).required(),
          progressionReady: Joi.boolean().required(),
          lastCompletedAt: timestamp.allow(null).required(),
        }),
      )
      .unique('exerciseId')
      .max(10000),
    recoveryCheckIns: Joi.array()
      .items(
        Joi.object({
          id: id.required(),
          sessionId: id.required(),
          quantity: integer.max(1000000).allow(null),
          exerciseId: id.required(),
          painLevel: Joi.string().valid('none', 'mild', 'pain').required(),
          energyLevel: Joi.string().valid('better', 'same', 'tired').required(),
          notes: Joi.string().allow('', null).max(10000),
          createdAt: timestamp.required(),
        }),
      )
      .unique('id')
      .max(10000),
  }).required(),
  plans: Joi.array().items(plan).unique('id').max(2000).required(),
  reminders: Joi.array().items(reminderSchema).unique('id').max(1000),
  exercises: Joi.array().items(exercise).unique('id').max(10000),
});

export function parseWorkoutSync(input: unknown): SyncPayload {
  const { value, error } = workoutSyncSchema.validate(input, {
    abortEarly: false,
    convert: false,
    allowUnknown: false,
  });
  if (error)
    throw new BadRequestException({
      message: 'Invalid workout sync payload.',
      fields: error.details.map((d) => d.path.join('.')),
    });
  return value as SyncPayload;
}
