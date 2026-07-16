import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { AuthSessionDto, ProfileResponseDto } from './dto/auth-response.dto';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';

/**
 * Accounts API consumed by the mobile app. The paths, request bodies and
 * response shapes are the exact contract `src/services/api/authApi.ts` speaks:
 *
 *   POST /v1/auth/signup  { email, password, displayName } -> { account, token }
 *   POST /v1/auth/login   { email, password }              -> { account, token }
 *   GET  /v1/auth/me      (Bearer)                          -> { account }
 */
@ApiTags('auth')
@Controller('v1/auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Post('signup')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an account and return a session.' })
  @ApiResponse({ status: 201, type: AuthSessionDto })
  @ApiResponse({ status: 409, description: 'Email already registered.' })
  signUp(@Body() dto: SignUpDto): Promise<AuthSessionDto> {
    return this.auth.signUp(dto);
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify credentials and return a session.' })
  @ApiResponse({ status: 200, type: AuthSessionDto })
  @ApiResponse({ status: 401, description: 'Wrong email or password.' })
  signIn(@Body() dto: SignInDto): Promise<AuthSessionDto> {
    return this.auth.signIn(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the signed-in account.' })
  @ApiResponse({ status: 200, type: ProfileResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or expired session.' })
  async me(
    @CurrentUser() principal: AuthenticatedUser,
  ): Promise<ProfileResponseDto> {
    const user = await this.users.getByIdOrFail(principal.id);
    return { account: this.users.toAccount(user) };
  }
}
