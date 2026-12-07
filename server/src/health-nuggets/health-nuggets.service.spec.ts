import { HealthNuggetsService } from './health-nuggets.service';
import { HealthNuggetCache } from '../entities/health-nugget-cache.entity';
import { Repository } from 'typeorm';
import * as medline from './medlineplus';
import fixtures from './reviewed-fixtures.json';
import { isApproved } from './reviewed-passages';
import { Test } from '@nestjs/testing';
import { HealthNuggetsController } from './health-nuggets.controller';
import request from 'supertest';

describe('Health nugget cache', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });
  function setup() {
    const rows = new Map<string, HealthNuggetCache>();
    const repository = {
      find: jest.fn(async () => [...rows.values()]),
      upsert: jest.fn(async (row: HealthNuggetCache) => {
        rows.set(row.id, row);
      }),
    };
    const service = new HealthNuggetsService(
      repository as unknown as Repository<HealthNuggetCache>,
    );
    const fetch = jest
      .spyOn(medline, 'fetchTopic')
      .mockImplementation(async (topic) =>
        fixtures.filter((item) => item.sourceUrl === topic.url),
      );
    return { rows, repository, service, fetch };
  }
  it('publishes only pinned passages, refreshes timestamps and persists idempotently', async () => {
    const { service, rows } = setup();
    await service.refresh();
    expect(rows.size).toBe(4);
    expect((await service.getDaily()).stale).toBe(false);
    const original = [...rows.values()][0].fetchedAt;
    jest.useFakeTimers().setSystemTime(original.getTime() + medline.DAY_MS);
    await service.refresh();
    expect(rows.size).toBe(4);
    expect([...rows.values()][0].fetchedAt.getTime()).toBeGreaterThan(
      original.getTime(),
    );
    expect((await service.getDaily()).items).toHaveLength(3);
    const restarted = new HealthNuggetsService({
      find: async () => [...rows.values()],
    } as Repository<HealthNuggetCache>);
    expect(await restarted.getDaily()).toEqual(await service.getDaily());
  });
  it('rotates once per UTC day, independent of repository order', async () => {
    const { service, repository, rows } = setup();
    await service.refresh();
    const a = await service.getDaily(new Date('2026-10-20T00:00:00Z'));
    repository.find.mockImplementation(async () =>
      [...rows.values()].reverse(),
    );
    const b = await service.getDaily(new Date('2026-10-20T23:59:59Z'));
    const c = await service.getDaily(new Date('2026-10-21T00:00:00Z'));
    expect(a.items).toEqual(b.items);
    expect(a.items).not.toEqual(c.items);
    expect(new Set(a.items.map((item) => item.id)).size).toBe(3);
  });
  it('retains old approved data and timestamps through an outage', async () => {
    const { service, fetch } = setup();
    await service.refresh();
    const before = await service.getDaily();
    fetch.mockRejectedValue(new Error('offline'));
    await service.refresh();
    expect(await service.getDaily()).toEqual({ ...before, stale: true });
  });
  it('never publishes changed advice; unchanged approved rows still refresh', async () => {
    const { service, fetch, rows } = setup();
    await service.refresh();
    const old = rows.get(fixtures[0].id)!;
    fetch.mockImplementation(async (topic) =>
      fixtures
        .filter((item) => item.sourceUrl === topic.url)
        .map((item) =>
          item.id === old.id
            ? { ...item, body: 'Changed advice is not approved.' }
            : item,
        ),
    );
    await service.refresh();
    expect(rows.get(old.id)).toEqual(old);
    expect((await service.getDaily()).stale).toBe(true);
    expect(isApproved({ ...fixtures[0], title: 'Changed title' })).toBe(false);
  });
  it('marks cached data stale at the 24 hour boundary', async () => {
    const { service, rows } = setup();
    await service.refresh();
    const timestamp = [...rows.values()][0].fetchedAt.getTime();
    expect(
      (await service.getDaily(new Date(timestamp + medline.DAY_MS - 1))).stale,
    ).toBe(false);
    expect(
      (await service.getDaily(new Date(timestamp + medline.DAY_MS))).stale,
    ).toBe(true);
  });
  it('returns an honest empty response on first-run outage', async () => {
    const { service, fetch } = setup();
    fetch.mockRejectedValue(new Error('offline'));
    await service.refresh();
    expect(await service.getDaily()).toEqual({
      items: [],
      fetchedAt: null,
      stale: true,
    });
  });
  it('does not block startup, avoids overlapping refreshes and clears its timer', async () => {
    jest.useFakeTimers();
    const { service, fetch } = setup();
    let resolve!: (items: medline.HealthNugget[]) => void;
    const pending = new Promise<medline.HealthNugget[]>((r) => {
      resolve = r;
    });
    fetch.mockReturnValue(pending);
    expect(service.onApplicationBootstrap()).toBeUndefined();
    await service.refresh();
    expect(fetch).toHaveBeenCalledTimes(5);
    service.onModuleDestroy();
    resolve([]);
    await Promise.resolve();
    jest.advanceTimersByTime(medline.DAY_MS);
    expect(fetch).toHaveBeenCalledTimes(5);
  });
  it('serves the exact public HTTP contract without credentials', async () => {
    const { service } = setup();
    await service.refresh();
    const module = await Test.createTestingModule({
      controllers: [HealthNuggetsController],
      providers: [{ provide: HealthNuggetsService, useValue: service }],
    }).compile();
    const app = module.createNestApplication();
    await app.init();
    try {
      const result = await request(app.getHttpServer())
        .get('/v1/health-nuggets')
        .expect(200);
      expect(Object.keys(result.body).sort()).toEqual([
        'fetchedAt',
        'items',
        'stale',
      ]);
      expect(result.body.items).toHaveLength(3);
      expect(Object.keys(result.body.items[0]).sort()).toEqual([
        'body',
        'category',
        'id',
        'sourceName',
        'sourceUpdatedAt',
        'sourceUrl',
        'title',
      ]);
    } finally {
      await app.close();
    }
  });

  it('returns honest empty data before the first successful refresh', async () => {
    const repository = { find: jest.fn().mockResolvedValue([]) };
    const service = new HealthNuggetsService(
      repository as unknown as Repository<HealthNuggetCache>,
    );
    expect(await service.getDaily()).toEqual({
      items: [],
      fetchedAt: null,
      stale: true,
    });
  });
});
