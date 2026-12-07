import {
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Response } from 'express';

const directory = join(__dirname, '../public/landing');
const assets: Record<string, string> = {
  'landing.css': 'text/css',
  'landing.js': 'application/javascript',
  'bootstrap.min.css': 'text/css',
  'bootstrap.bundle.min.js': 'application/javascript',
  'bootstrap-LICENSE.txt': 'text/plain',
  'mark.svg': 'image/svg+xml',
  'app-home.png': 'image/png',
  'app-plan.png': 'image/png',
  'app-reminders.png': 'image/png',
  'app-library.png': 'image/png',
  'app-session.png': 'image/png',
  'app-celebration.png': 'image/png',
  'app-stats.png': 'image/png',
};

@ApiExcludeController()
@Controller()
export class LandingController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  index(@Res() response: Response): void {
    this.sendPage(response, 'index.html');
  }

  @Get(['privacy', 'privacy/'])
  privacy(@Res() response: Response): void {
    this.sendPage(response, 'privacy/index.html');
  }

  private sendPage(response: Response, filename: string): void {
    const configured = this.config.get<string>('PUBLIC_BASE_PATH') || '';
    const base = /^\/[a-zA-Z0-9/_-]*$/.test(configured)
      ? configured.replace(/\/$/, '')
      : '';
    const html = readFileSync(join(directory, filename), 'utf8').replace(
      /__BASE__/g,
      base,
    );
    response.setHeader('Cache-Control', 'public, max-age=300');
    response.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    );
    response.type('html').send(html);
  }

  @Get('landing-assets/:name')
  asset(@Param('name') name: string, @Res() response: Response): void {
    if (!Object.prototype.hasOwnProperty.call(assets, name))
      throw new NotFoundException();
    response.setHeader('Cache-Control', 'public, max-age=3600');
    response.type(assets[name]).sendFile(join(directory, name));
  }
}

@Module({ controllers: [LandingController] })
export class LandingModule {}
