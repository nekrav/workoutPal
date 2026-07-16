import { config as loadEnv } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';

import { entities } from '../entities';

// The TypeORM CLI (migration generate/run/revert) runs outside the Nest
// application context, so it loads env itself.
loadEnv();

const parseBool = (value: string | undefined, fallback = false): boolean =>
  value === undefined ? fallback : value === 'true' || value === '1';

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USER ?? 'workoutpal',
  password: process.env.DATABASE_PASSWORD ?? 'workoutpal',
  database: process.env.DATABASE_NAME ?? 'workoutpal',
  ssl: parseBool(process.env.DATABASE_SSL)
    ? { rejectUnauthorized: false }
    : false,
  entities,
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
  logging: parseBool(process.env.DATABASE_LOGGING),
};

// Default export is what the TypeORM CLI expects.
const dataSource = new DataSource(dataSourceOptions);
export default dataSource;
