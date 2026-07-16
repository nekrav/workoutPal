import { ApiProperty } from '@nestjs/swagger';

import { AccountDto } from '../../users/dto/account.dto';

/**
 * Response for signup/login — exactly the mobile app's `AuthSession` type
 * ({ account, token }).
 */
export class AuthSessionDto {
  @ApiProperty({ type: AccountDto })
  account!: AccountDto;

  @ApiProperty({
    description: 'JWT access token. Send as `Authorization: Bearer <token>`.',
  })
  token!: string;
}

/** Response for `GET /v1/auth/me` — the mobile client reads `{ account }`. */
export class ProfileResponseDto {
  @ApiProperty({ type: AccountDto })
  account!: AccountDto;
}
