import { ApiProperty } from '@nestjs/swagger';

/**
 * Public, UI-facing projection of a user — exactly the mobile app's `Account`
 * type. Secrets (password hash, role, status) are never included here.
 */
export class AccountDto {
  @ApiProperty({ example: 'user_lz4k1p_9f2a1b3c' })
  id!: string;

  @ApiProperty({ example: 'athlete@example.com' })
  email!: string;

  @ApiProperty({ example: 'Desk Athlete' })
  displayName!: string;

  @ApiProperty({
    example: false,
    description:
      'Whether the owner has confirmed this email via the verification link. ' +
      'Accounts work either way; only the leaderboard requires `true`.',
  })
  emailVerified!: boolean;

  @ApiProperty({
    example: '2026-07-09T12:34:56.000Z',
    description: 'ISO-8601 creation timestamp.',
  })
  createdAt!: string;
}
