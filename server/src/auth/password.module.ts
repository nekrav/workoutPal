import { Module } from '@nestjs/common';

import { PasswordService } from './password.service';

/**
 * Tiny module exposing password hashing. Its own module (rather than living in
 * AuthModule) so UsersModule can depend on it without creating a cycle with
 * AuthModule.
 */
@Module({
  providers: [PasswordService],
  exports: [PasswordService],
})
export class PasswordModule {}
