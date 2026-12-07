import 'reflect-metadata';
import { hash } from 'bcryptjs';
import dataSource from '../data-source';
import { SessionLog, User } from '../../entities';
import { buildDemoFixtures } from './demo-fixtures';
async function run(): Promise<void> {
  if (
    process.env.DEMO_DEPLOYMENT !== 'true' ||
    process.env.DATABASE_NAME !== 'repbreak_demo'
  )
    throw new Error('Refusing to seed outside isolated repbreak_demo.');
  const password = process.env.DEMO_ACCOUNT_PASSWORD;
  if (!password || password.length < 16)
    throw new Error('A strong demo account password is required.');
  const passwordHash = await hash(password, 12);
  await dataSource.initialize();
  try {
    const fixtures = buildDemoFixtures(new Date());
    await dataSource.transaction(async (manager) => {
      for (const fixture of fixtures) {
        const existing = await manager.findOneBy(User, { id: fixture.user.id });
        if (
          existing &&
          (existing.email !== fixture.user.email || existing.role !== 'user')
        )
          throw new Error('Reserved demo ID collision.');
        await manager.save(User, { ...fixture.user, passwordHash });
        for (const session of fixture.sessions)
          await manager.save(SessionLog, session);
      }
    });
    console.log(
      JSON.stringify({
        demoAccounts: fixtures.map((f) => ({
          email: f.user.email,
          name: f.user.displayName,
        })),
        sessionCount: fixtures.reduce((sum, f) => sum + f.sessions.length, 0),
      }),
    );
  } finally {
    await dataSource.destroy();
  }
}
run().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Demo seed failed');
  process.exitCode = 1;
});
