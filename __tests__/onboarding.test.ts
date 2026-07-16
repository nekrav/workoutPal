import {
  completeOnboardingDraft,
  defaultOnboardingDraft,
  parseOnboardingAssessment,
  serializeOnboardingAssessment,
} from '../src/services/onboarding';

it('completes and round-trips onboarding assessment safely', () => {
  const assessment = completeOnboardingDraft(
    {
      ...defaultOnboardingDraft,
      goal: 'build_strength',
      level: 'advanced',
      timeAvailability: 10,
      equipment: ['none', 'bands'],
      limitations: ['wrists', 'wrists'],
      workoutDays: [5, 1, 1],
      reminderTime: '08:30',
    },
    new Date('2026-07-12T10:00:00.000Z'),
  );

  expect(assessment.equipment).toEqual(['none']);
  expect(assessment.limitations).toEqual(['wrists']);
  expect(assessment.workoutDays).toEqual([1, 5]);
  expect(
    parseOnboardingAssessment(serializeOnboardingAssessment(assessment)),
  ).toEqual(assessment);
});

it('rejects malformed persisted assessment JSON', () => {
  expect(parseOnboardingAssessment('{bad json')).toBeNull();
  expect(parseOnboardingAssessment(JSON.stringify({goal: 'bad'}))).toBeNull();
});
