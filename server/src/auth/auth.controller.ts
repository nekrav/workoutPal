import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  GoneException,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';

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
import {
  ResendVerificationResponseDto,
  VerifyEmailDto,
} from './dto/verify-email.dto';
import {
  EmailVerificationService,
  VerifyEmailOutcome,
} from './email-verification.service';

/**
 * Accounts API consumed by the mobile app. The paths, request bodies and
 * response shapes are the exact contract `src/services/api/authApi.ts` speaks:
 *
 *   POST /v1/auth/signup              { email, password, displayName } -> { account, token }
 *   POST /v1/auth/login               { email, password }              -> { account, token }
 *   GET  /v1/auth/me                  (Bearer)                          -> { account }
 *   DELETE /v1/auth/me                (Bearer)                          -> 204
 *   POST /v1/auth/resend-verification (Bearer)                          -> { sent, email }
 *   POST /v1/auth/verify-email        { token }                         -> { account }
 *   GET  /v1/auth/verify-email?token= (link target from the email)      -> HTML page
 *
 * Sign-up returns a usable session immediately; `account.emailVerified` flips
 * to true once the emailed link is opened. Only the leaderboard requires it.
 */
@ApiTags('auth')
@Controller('v1/auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
    private readonly verification: EmailVerificationService,
  ) {}

  @Post('signup')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Create an account and return a session. Sends a verification email; the account is usable before it is opened.',
  })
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

  @Delete('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Permanently delete the signed-in mobile account.' })
  @ApiResponse({ status: 204, description: 'Account and owned data deleted.' })
  @ApiResponse({
    status: 401,
    description: 'Missing or expired bearer session.',
  })
  @ApiResponse({
    status: 403,
    description: 'Account is not eligible for self-deletion.',
  })
  async deleteMe(
    @CurrentUser() principal: AuthenticatedUser,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    // The shared JWT strategy also accepts the admin browser cookie. That
    // credential alone must never authorize a mobile deletion.
    if (
      !authorization ||
      !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/i.test(
        authorization,
      )
    ) {
      throw new UnauthorizedException('A bearer session is required.');
    }
    await this.users.deleteOwnAccount(principal.id);
  }

  @Post('resend-verification')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Email a fresh verification link to the signed-in account.',
  })
  @ApiResponse({ status: 200, type: ResendVerificationResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or expired session.' })
  @ApiResponse({ status: 409, description: 'Email already verified.' })
  @ApiResponse({ status: 429, description: 'Resend cooldown still running.' })
  @ApiResponse({ status: 503, description: 'The email could not be sent.' })
  async resendVerification(
    @CurrentUser() principal: AuthenticatedUser,
  ): Promise<ResendVerificationResponseDto> {
    const { email } = await this.verification.resend(principal.id);
    return { sent: true, email };
  }

  @Post('verify-email')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Redeem a verification token (JSON; for in-app deep links).',
  })
  @ApiResponse({ status: 200, type: ProfileResponseDto })
  @ApiResponse({ status: 400, description: 'Token invalid or already used.' })
  @ApiResponse({ status: 410, description: 'Token expired.' })
  async verifyEmail(@Body() dto: VerifyEmailDto): Promise<ProfileResponseDto> {
    const result = await this.verification.verify(dto.token);
    if (result.outcome === 'expired') {
      throw new GoneException(VERIFY_COPY.expired.body);
    }
    if (result.outcome !== 'verified' || !result.user) {
      throw new BadRequestException(VERIFY_COPY.invalid.body);
    }
    return { account: this.users.toAccount(result.user) };
  }

  /**
   * The link in the email lands here. It is opened in a phone or desktop
   * browser, so it answers with a small self-contained HTML page rather than
   * JSON, and always with the real outcome in the status code.
   */
  @Get('verify-email')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Verification link target from the email (renders an HTML page).',
  })
  @ApiQuery({ name: 'token', required: true })
  @ApiProduces('text/html')
  @ApiResponse({ status: 200, description: 'Email verified.' })
  @ApiResponse({ status: 400, description: 'Token invalid or already used.' })
  @ApiResponse({ status: 410, description: 'Token expired.' })
  async verifyEmailPage(
    @Query('token') token: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.verification.verify(
      typeof token === 'string' ? token : '',
    );
    const copy = VERIFY_COPY[result.outcome];
    // The token sits in the URL: keep the page out of caches and history-sync.
    res.setHeader('Cache-Control', 'no-store');
    res.status(copy.status).render('auth/verify-email', {
      layout: false,
      outcome: result.outcome,
      title: copy.title,
      body: copy.body,
      displayName: result.user?.displayName ?? null,
    });
  }
}

const VERIFY_COPY: Record<
  VerifyEmailOutcome,
  { status: number; title: string; body: string }
> = {
  verified: {
    status: HttpStatus.OK,
    title: 'Email verified',
    body: 'Your RepBreak email is confirmed and you now appear on the leaderboards. You can close this page and head back to the app.',
  },
  expired: {
    status: HttpStatus.GONE,
    title: 'This link has expired',
    body: 'Verification links only last a short while. Open RepBreak, go to Account and tap “Resend verification email” to get a new one.',
  },
  invalid: {
    status: HttpStatus.BAD_REQUEST,
    title: 'This link is not valid',
    body: 'The link is incomplete or was already used. If you have already verified, you are all set. Otherwise open RepBreak, go to Account and tap “Resend verification email”.',
  },
};
