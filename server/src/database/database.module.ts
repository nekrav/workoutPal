import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DatabaseConfig } from '../config/configuration';
import { entities } from '../entities';

/**
 * Wires TypeORM to PostgreSQL using validated configuration. Schema is managed
 * by migrations in production (`synchronize: false`); `DATABASE_SYNCHRONIZE`
 * may be enabled locally for a zero-migration dev loop.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const db = config.get<DatabaseConfig>('database')!;
        return {
          type: 'postgres',
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          database: db.database,
          entities,
          synchronize: db.synchronize,
          logging: db.logging,
          ssl: db.ssl ? { rejectUnauthorized: false } : false,
          autoLoadEntities: true,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
