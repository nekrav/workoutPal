import { buildDemoFixtures } from './demo-fixtures';
it('creates labeled synthetic accounts and stable session IDs with past timestamps', () => {
  const now = new Date('2026-10-20T12:00:00Z');
  const fixtures = buildDemoFixtures(now);
  expect(fixtures).toHaveLength(4);
  expect(new Set(fixtures.map((f) => f.user.email)).size).toBe(4);
  const sessions = fixtures.flatMap((f) => f.sessions);
  expect(new Set(sessions.map((s) => s.id)).size).toBe(sessions.length);
  for (const fixture of fixtures) {
    expect(fixture.user.displayName).toContain('DEMO');
    for (const session of fixture.sessions) {
      expect(session.completedAt.getTime()).toBeLessThan(now.getTime());
      expect(session.score).toBeGreaterThan(0);
    }
  }
  expect(buildDemoFixtures(now)).toEqual(fixtures);
});
