import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../src/database/data-source';
import { HealthNuggetCache } from '../src/entities/health-nugget-cache.entity';
import { HealthNuggetsModule } from '../src/health-nuggets/health-nuggets.module';
import { HealthNuggetsService } from '../src/health-nuggets/health-nuggets.service';
import * as medline from '../src/health-nuggets/medlineplus';
import { HealthNuggets1783800004000 } from '../src/database/migrations/1783800004000-HealthNuggets';

// Opt-in network + real PostgreSQL verification. Never touches an unknown DB.
describe('health nuggets PostgreSQL and live MedlinePlus', () => {
  it('migrates, fetches, serves public cards, retains them after restart/outage, and rolls back', async () => {
    if (
      process.env.DATABASE_NAME !== 'repbreak_nuggets_test' ||
      process.env.DATABASE_PORT !== '55440' ||
      process.env.HEALTH_NUGGETS_LIVE !== 'true'
    ) {
      throw new Error(
        'Requires isolated repbreak_nuggets_test on 55440 and HEALTH_NUGGETS_LIVE=true',
      );
    }
    const options = {
      ...dataSourceOptions,
      migrations: [HealthNuggets1783800004000],
    };
    const db = await new DataSource(options).initialize();
    await db.runMigrations();
    const module = await Test.createTestingModule({
      imports: [TypeOrmModule.forRoot(options), HealthNuggetsModule],
    }).compile();
    const app = module.createNestApplication();
    const service = app.get(HealthNuggetsService);
    try {
      await service.refresh();
      const rows = await db.getRepository(HealthNuggetCache).find();
      expect(rows.length).toBeGreaterThanOrEqual(3);
      expect(rows.every((row) => row.item.body.length <= 600)).toBe(true);
      // Avoid a second external request round on Nest startup.
      service.onModuleDestroy();
      await app.init();
      const result = await request(app.getHttpServer())
        .get('/v1/health-nuggets')
        .expect(200);
      expect(result.body.items).toHaveLength(3);
      expect(result.body.stale).toBe(false);
      const restarted = new HealthNuggetsService(
        db.getRepository(HealthNuggetCache),
      );
      expect(await restarted.getDaily()).toEqual(result.body);
      const unavailable = jest
        .spyOn(medline, 'fetchTopic')
        .mockRejectedValue(new Error('intentional outage'));
      await restarted.refresh();
      unavailable.mockRestore();
      expect(await restarted.getDaily()).toEqual({
        ...result.body,
        stale: true,
      });
      expect(await db.getRepository(HealthNuggetCache).count()).toBe(
        rows.length,
      );
      console.log(
        JSON.stringify({
          persisted: rows.length,
          publicCards: result.body.items.length,
          fetchedAt: result.body.fetchedAt,
          titles: rows.map((row) => row.item.title),
        }),
      );
    } finally {
      jest.restoreAllMocks();
      await app.close();
      await db.undoLastMigration();
      expect(
        await db.query(
          "SELECT to_regclass('public.health_nugget_cache') AS name",
        ),
      ).toEqual([{ name: null }]);
      await db.destroy();
    }
  }, 45000);
});
