/**
 * Typed configuration factory. Reads the (already-validated) environment into a
 * structured object consumed via `ConfigService` throughout the app.
 */
export interface AppConfig {
  env: string;
  port: number;
  corsOrigins: string[] | '*';
}

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  synchronize: boolean;
  logging: boolean;
  ssl: boolean;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
  adminSessionExpiresIn: string;
}

export interface AdminSeedConfig {
  email: string;
  password: string;
  displayName: string;
}

export interface PurchasesConfig {
  appleBundleId: string;
  googlePackageName: string;
  googleServiceAccountJson: string;
}

const parseBool = (value: string | undefined, fallback = false): boolean => {
  if (value === undefined) {
    return fallback;
  }
  return value === 'true' || value === '1';
};

const parseOrigins = (value: string | undefined): string[] | '*' => {
  if (!value || value.trim() === '*') {
    return '*';
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export default () => ({
  app: {
    env: process.env.NODE_ENV ?? 'development',
    port: parseInt(process.env.PORT ?? '3000', 10),
    corsOrigins: parseOrigins(process.env.CORS_ORIGINS),
  } satisfies AppConfig,
  database: {
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    username: process.env.DATABASE_USER ?? 'workoutpal',
    password: process.env.DATABASE_PASSWORD ?? 'workoutpal',
    database: process.env.DATABASE_NAME ?? 'workoutpal',
    synchronize: parseBool(process.env.DATABASE_SYNCHRONIZE),
    logging: parseBool(process.env.DATABASE_LOGGING),
    ssl: parseBool(process.env.DATABASE_SSL),
  } satisfies DatabaseConfig,
  jwt: {
    secret: process.env.JWT_SECRET ?? 'change-me',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '30d',
    adminSessionExpiresIn: process.env.ADMIN_SESSION_EXPIRES_IN ?? '8h',
  } satisfies JwtConfig,
  adminSeed: {
    email: process.env.ADMIN_EMAIL ?? 'admin@workoutpal.com',
    password: process.env.ADMIN_PASSWORD ?? 'changeme123',
    displayName: process.env.ADMIN_DISPLAY_NAME ?? 'WorkoutPal Admin',
  } satisfies AdminSeedConfig,
  purchases: {
    appleBundleId:
      process.env.APPLE_BUNDLE_ID ?? 'com.milleniumgroup.workoutpal',
    googlePackageName: process.env.GOOGLE_PLAY_PACKAGE_NAME ?? 'com.workoutpal',
    googleServiceAccountJson:
      process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON ?? '',
  } satisfies PurchasesConfig,
});
