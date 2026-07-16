import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MinLength } from 'class-validator';

/**
 * Sign-up payload. Validation mirrors the mobile client's rules: a valid email,
 * a password of at least 8 characters, and a display name of at least 2
 * (trimmed) characters.
 */
export class SignUpDto {
  @ApiProperty({ example: 'athlete@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email!: string;

  @ApiProperty({ example: 'strongpassword', minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  password!: string;

  @ApiProperty({ example: 'Desk Athlete', minLength: 2 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'Display name must be at least 2 characters.' })
  displayName!: string;
}
