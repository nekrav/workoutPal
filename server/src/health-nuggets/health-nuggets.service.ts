import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HealthNuggetCache } from '../entities/health-nugget-cache.entity';
import { DAY_MS, fetchTopic, TOPICS } from './medlineplus';
import { isApproved } from './reviewed-passages';

@Injectable()
export class HealthNuggetsService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(HealthNuggetsService.name);
  private timer?: NodeJS.Timeout;
  private refreshing = false;
  private stopped = false;
  private failed = false;

  constructor(
    @InjectRepository(HealthNuggetCache)
    private readonly cache: Repository<HealthNuggetCache>,
  ) {}

  onApplicationBootstrap(): void {
    // Startup is never held hostage by an external network request.
    void this.refresh();
    this.timer = setInterval(() => {
      void this.refresh();
    }, DAY_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
  }

  async refresh(): Promise<void> {
    if (this.refreshing || this.stopped) return;
    this.refreshing = true;
    try {
      // Five fixed HTTPS requests, at most 8 seconds each, run concurrently.
      const results = await Promise.allSettled(TOPICS.map(fetchTopic));
      this.failed = results.some((r) => r.status === 'rejected');
      const fetchedAt = new Date();
      for (const result of results) {
        if (result.status !== 'fulfilled' || this.stopped) continue;
        for (const item of result.value) {
          if (!isApproved(item)) {
            this.failed = true;
            continue;
          }
          await this.cache.upsert({ id: item.id, item, fetchedAt }, ['id']);
        }
      }
      if (this.failed)
        this.logger.warn(
          'Some health topics unavailable or awaiting passage review; retaining approved cache.',
        );
    } catch {
      this.failed = true;
      this.logger.warn(
        'Health nugget refresh failed; retaining approved cache.',
      );
    } finally {
      this.refreshing = false;
    }
  }

  async getDaily(now = new Date()) {
    const rows = (await this.cache.find())
      .filter((row) => isApproved(row.item))
      .sort((a, b) => a.id.localeCompare(b.id));
    if (!rows.length) return { items: [], fetchedAt: null, stale: true };
    const offset = Math.floor(now.getTime() / DAY_MS) % rows.length;
    const items = [...rows.slice(offset), ...rows.slice(0, offset)]
      .slice(0, 3)
      .map((row) => row.item);
    const oldest = Math.min(...rows.map((row) => row.fetchedAt.getTime()));
    return {
      items,
      fetchedAt: new Date(oldest).toISOString(),
      stale: this.failed || now.getTime() - oldest >= DAY_MS,
    };
  }
}
