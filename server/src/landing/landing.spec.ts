import { INestApplication } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { LandingModule } from './landing.module';

describe('RepBreak landing page', () => {
  let app: INestApplication;
  const config = { get: jest.fn(() => '/demos/repbreak') };
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        LandingModule,
      ],
    })
      .overrideProvider(ConfigService)
      .useValue(config)
      .compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterAll(async () => app.close());
  it('serves complete HTML with subpath-safe, self-hosted assets and honest availability', async () => {
    const result = await request(app.getHttpServer()).get('/').expect(200);
    expect(result.headers['content-type']).toContain('text/html');
    expect(result.headers['content-security-policy']).toContain(
      "script-src 'self'",
    );
    expect(result.text).toContain(
      '/demos/repbreak/landing-assets/bootstrap.min.css',
    );
    expect(result.text).toContain('Public downloads are not available yet.');
    expect(result.text).toContain('Health nuggets, with sources');
    expect(result.text).toContain('Genuine Release-build screens');
    expect(result.text).toContain(
      '/demos/repbreak/landing-assets/app-home.png',
    );
    expect(result.text).toContain('Know what today needs.');
    expect(result.text).toContain('Build the day you can do.');
    expect(result.text).toContain('Schedule a gentle nudge.');
    expect(result.text).toContain('Find a movement that fits.');
    expect(result.text).toContain('Let the timer hold your focus.');
    expect(result.text).toContain('Make the small win count.');
    expect(result.text).toContain('See consistency taking shape.');
    expect(result.text.match(/<img[^>]+app-[^>]+alt="[^"]+"/g)).toHaveLength(7);
    const featureSections = [
      ['feature-home', 'app-home.png'],
      ['feature-planning', 'app-plan.png'],
      ['feature-reminders', 'app-reminders.png'],
      ['feature-library', 'app-library.png'],
      ['feature-session', 'app-session.png'],
      ['feature-rewards', 'app-celebration.png'],
      ['feature-progress', 'app-stats.png'],
    ];
    for (const [id, image] of featureSections) {
      expect(result.text).toMatch(
        new RegExp(
          `<article class="feature-section" id="${id}"[\\s\\S]*?<ul class="feature-list">[\\s\\S]*?${image}[\\s\\S]*?</article>`,
        ),
      );
    }
    expect(result.text.match(/<article class="feature-section"/g)).toHaveLength(
      7,
    );
    expect(result.text.match(/<ul class="feature-list">/g)).toHaveLength(7);
    expect(result.text).not.toContain('showcase-grid');
    expect(result.text).not.toContain('overflow-x-auto');
    expect(result.text).not.toContain('__BASE__');
    expect(result.text).not.toContain('cdn.jsdelivr.net');
    expect(result.text).toContain(
      'href="/demos/repbreak/privacy/">Privacy Policy</a>',
    );
  });
  it('serves the privacy policy at a public, subpath-safe route', async () => {
    const result = await request(app.getHttpServer())
      .get('/privacy/')
      .expect(200);
    expect(result.headers['content-type']).toContain('text/html');
    expect(result.headers['content-security-policy']).toContain(
      "default-src 'self'",
    );
    expect(result.text).toContain('<h1 id="privacy-title">Privacy Policy</h1>');
    expect(result.text).toContain('Sarken Tech');
    expect(result.text).toContain('solutions@siteclinch.com');
    expect(result.text).toContain(
      'href="/demos/repbreak/landing-assets/landing.css"',
    );
    expect(result.text).toContain('href="/demos/repbreak/">Back to RepBreak');
    expect(result.text).not.toContain('__BASE__');
  });
  it('also serves the privacy policy without a trailing slash', async () => {
    await request(app.getHttpServer()).get('/privacy').expect(200);
  });
  it.each([
    'landing.css',
    'landing.js',
    'bootstrap.min.css',
    'bootstrap.bundle.min.js',
    'mark.svg',
    'bootstrap-LICENSE.txt',
    'app-home.png',
    'app-plan.png',
    'app-reminders.png',
    'app-library.png',
    'app-session.png',
    'app-celebration.png',
    'app-stats.png',
  ])('serves approved asset %s', async (name) => {
    await request(app.getHttpServer())
      .get(`/landing-assets/${name}`)
      .expect(200);
  });
  it.each(['.env', 'landing.module.ts', 'index.html', '__proto__'])(
    'does not expose unapproved file %s',
    async (name) => {
      await request(app.getHttpServer())
        .get(`/landing-assets/${name}`)
        .expect(404);
    },
  );
  it('supports root hosting and rejects unsafe base path values', async () => {
    config.get.mockReturnValueOnce('');
    const root = await request(app.getHttpServer()).get('/').expect(200);
    expect(root.text).toContain('href="/landing-assets/landing.css"');
    config.get.mockReturnValueOnce('\"><script>alert(1)</script>');
    const rejected = await request(app.getHttpServer()).get('/').expect(200);
    expect(rejected.text).not.toContain('alert(1)');
    expect(rejected.text).toContain('href="/landing-assets/landing.css"');
  });
});
