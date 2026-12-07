import { SeedService } from './seed.service';
import { ConfigService } from '@nestjs/config';
it('does not create demo athletes by default', async () => {
  const service = new SeedService(
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    new ConfigService({ seedDemo: false }),
  );
  jest.spyOn(service, 'seedExerciseLibrary').mockResolvedValue();
  jest.spyOn(service, 'seedAdmin').mockResolvedValue();
  const demo = jest.spyOn(service, 'seedDemoAthlete').mockResolvedValue();
  await service.run();
  expect(demo).not.toHaveBeenCalled();
});
