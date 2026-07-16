import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import configuration from './configuration';
import { envValidationSchema } from './env.validation';

/**
 * Global configuration module. Loads and validates env once, and exposes the
 * typed `configuration()` factory. Imported by both the HTTP app and the seed
 * runner so they share identical config behaviour.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [configuration],
      validationSchema: envValidationSchema,
      validationOptions: { allowUnknown: true, abortEarly: false },
    }),
  ],
})
export class AppConfigModule {}
