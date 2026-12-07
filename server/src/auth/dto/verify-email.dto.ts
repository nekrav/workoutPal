import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** Body of `POST /v1/auth/verify-email`: the token from the emailed link. */
export class VerifyEmailDto {
  @ApiProperty({
    description: 'The `token` query parameter from the verification link.',
  })
  @IsString()
  @MinLength(16, { message: 'Invalid verification token.' })
  @MaxLength(256, { message: 'Invalid verification token.' })
  token!: string;
}

/** Response of `POST /v1/auth/resend-verification`. */
export class ResendVerificationResponseDto {
  @ApiProperty({ example: true })
  sent!: boolean;

  @ApiProperty({
    example: 'athlete@example.com',
    description: 'Where the email went, so the app can show it.',
  })
  email!: string;
}
