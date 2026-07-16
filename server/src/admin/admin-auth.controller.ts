import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

import { AuthService } from '../auth/auth.service';
import { AppConfig, JwtConfig } from '../config/configuration';
import { parseDurationMs } from '../common/utils/duration';

const COOKIE_NAME = 'admin_session';

/**
 * Login/logout for the server-rendered admin panel. On success it stores a
 * short-lived JWT in an httpOnly `admin_session` cookie; the panel guard reads
 * it back on every request.
 */
@Controller('admin')
export class AdminAuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Get('login')
  loginPage(@Req() req: Request, @Res() res: Response): void {
    // Already signed in? Go to the dashboard.
    if (req.cookies?.[COOKIE_NAME]) {
      res.redirect('/admin');
      return;
    }
    res.render('admin/login', {
      title: 'Sign in',
      error: null,
    });
  }

  @Post('login')
  async login(
    @Body('email') email: string,
    @Body('password') password: string,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const user = await this.auth.validateCredentials(
        email ?? '',
        password ?? '',
      );

      if (user.role !== 'admin') {
        res.status(403).render('admin/login', {
          title: 'Sign in',
          error: 'This account does not have admin access.',
          email,
        });
        return;
      }

      const jwtConfig = this.config.get<JwtConfig>('jwt')!;
      const token = this.auth.issueToken(user, jwtConfig.adminSessionExpiresIn);
      const isProd = this.config.get<AppConfig>('app')!.env === 'production';

      res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        maxAge: parseDurationMs(jwtConfig.adminSessionExpiresIn),
        path: '/',
      });
      res.redirect('/admin');
    } catch {
      res.status(401).render('admin/login', {
        title: 'Sign in',
        error: 'Wrong email or password.',
        email,
      });
    }
  }

  @Post('logout')
  logout(@Res() res: Response): void {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.redirect('/admin/login');
  }

  @Get('logout')
  logoutGet(@Res() res: Response): void {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.redirect('/admin/login');
  }
}
