import { envValidationSchema } from './env.validation';
it('rejects unsafe public subpaths and accepts the demo prefix', () => {
  const base = { JWT_SECRET: 'unit-test-key-not-production' };
  expect(
    envValidationSchema.validate({
      ...base,
      PUBLIC_BASE_PATH: '/demos/repbreak',
    }).error,
  ).toBeUndefined();
  for (const prefix of [
    '//outside.test',
    '/demo?inject=1',
    'https://outside.test',
  ]) {
    expect(
      envValidationSchema.validate({ ...base, PUBLIC_BASE_PATH: prefix }).error,
    ).toBeDefined();
  }
});
