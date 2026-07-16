import * as Joi from 'joi';

/**
 * Schema for all environment variables the API depends on. Validated once at
 * startup so a misconfigured deployment fails fast with a clear message rather
 * than surfacing as a confusing runtime error later.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  CORS_ORIGINS: Joi.string().default('*'),

  DATABASE_HOST: Joi.string().default('localhost'),
  DATABASE_PORT: Joi.number().port().default(5432),
  DATABASE_USER: Joi.string().default('workoutpal'),
  DATABASE_PASSWORD: Joi.string().allow('').default('workoutpal'),
  DATABASE_NAME: Joi.string().default('workoutpal'),
  DATABASE_SYNCHRONIZE: Joi.boolean().default(false),
  DATABASE_LOGGING: Joi.boolean().default(false),
  DATABASE_SSL: Joi.boolean().default(false),

  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default('30d'),
  ADMIN_SESSION_EXPIRES_IN: Joi.string().default('8h'),

  ADMIN_EMAIL: Joi.string().email().default('admin@workoutpal.com'),
  ADMIN_PASSWORD: Joi.string().min(8).default('changeme123'),
  ADMIN_DISPLAY_NAME: Joi.string().default('WorkoutPal Admin'),

  APPLE_BUNDLE_ID: Joi.string().default('com.milleniumgroup.workoutpal'),
  GOOGLE_PLAY_PACKAGE_NAME: Joi.string().default('com.workoutpal'),
  GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: Joi.string().allow('').default(''),
});
