import { ValidationPipe as NestValidationPipe } from '@nestjs/common';

/**
 * Project-wide validation pipe. Strips unknown properties, applies DTO
 * transforms (`@Type`), and tolerates extra fields (so a newer mobile client
 * can send fields an older server does not know about without a 400).
 */
export class ValidationPipe extends NestValidationPipe {
  constructor() {
    super({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    });
  }
}
