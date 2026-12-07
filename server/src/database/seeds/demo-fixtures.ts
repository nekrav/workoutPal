import { scoreForSession, xpForSession } from '../../sessions/stats';
export function buildDemoFixtures(now: Date) {
  const exercises = [
    ['exercise_bodyweight_push_up', 'Push-Up'],
    ['exercise_bodyweight_bodyweight_squat', 'Bodyweight Squat'],
    ['exercise_bodyweight_plank', 'Plank'],
  ];
  return ['Maya', 'Liam', 'Sofia', 'Noah'].map((name, index) => {
    const ownerId = `demo_${name.toLowerCase()}`;
    const user = {
      id: ownerId,
      email: `demo.${name.toLowerCase()}@repbreak.test`,
      displayName: `DEMO · ${name}`,
      role: 'user' as const,
      status: 'active' as const,
      // Demo addresses are undeliverable, so they are seeded already verified;
      // otherwise the roster would be hidden from the leaderboard.
      emailVerifiedAt: new Date(now.getTime() - 30 * 86400000),
    };
    const sessions = [0, 1, 2, 3, 4, 5, 6, 14, 21].flatMap((day) =>
      Array.from({ length: index + 2 }, (_, slot) => {
        const duration = (index + 3) * 60;
        const completedAt = new Date(
          now.getTime() - day * 86400000 - 3600000 - slot * 900000,
        );
        const startedAt = new Date(completedAt.getTime() - duration * 1000);
        const exercise = exercises[slot % exercises.length];
        return {
          id: `demo_session_${name.toLowerCase()}_${day}_${slot}`,
          ownerId,
          exerciseId: exercise[0],
          exerciseName: exercise[1],
          plannedSeconds: duration,
          actualSeconds: duration,
          xp: xpForSession(duration, () => 1).xp,
          score: scoreForSession(duration),
          status: 'completed' as const,
          startedAt,
          completedAt,
          logDate: completedAt.toISOString().slice(0, 10),
          quantity: slot % exercises.length === 2 ? null : (index + 1) * 10,
        };
      }),
    );
    return { user, sessions };
  });
}
