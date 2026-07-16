import { Module } from '@nestjs/common';

import { AppConfigModule } from '../../config/config.module';
import { DatabaseModule } from '../database.module';
import { SeedModule } from './seed.module';

/**
 * Minimal module graph for the standalone seed runner — config, database and
 * the seed providers, without the HTTP controllers.
 */
@Module({
  imports: [AppConfigModule, DatabaseModule, SeedModule],
})
export class SeedBootstrapModule {}
