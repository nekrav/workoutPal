import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MailService } from '../mail/mail.service';

/**
 * Liveness/readiness probe. Also verifies the database is reachable and
 * reports which mail transport is active, so a deployment that is only
 * logging verification emails (instead of sending them) is visible from
 * outside.
 */
@ApiTags('health')
@Controller()
export class HealthController {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly mail: MailService,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Service, database and mail-transport health.' })
  async health() {
    let database = 'up';
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      database = 'down';
    }
    return {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      mail: this.mail.transport,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
