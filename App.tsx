/**
 * WorkoutPal — movement breaks for desk workers, made as easy as a Duolingo
 * lesson: a reminder taps you on the shoulder, one tap starts a guided timed
 * exercise, and finishing logs the session, feeds your streak, and earns XP.
 * @format
 */

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  createExercise,
  deleteDailyWorkoutPlan,
  deleteReminderPlan,
  getDailyWorkoutPlans,
  getDayActivity,
  getExerciseMastery,
  getExercises,
  getMuscleActivityCounts,
  getRecentRecoveryCheckIns,
  getRecentSessions,
  getReminderPlans,
  getSetting,
  getTotalXp,
  incrementSessionXp,
  initializeDatabase,
  logSession,
  recordExerciseMastery,
  saveDailyWorkoutPlan,
  saveRecoveryCheckIn,
  saveReminderPlan,
  seedInitialWorkoutData,
  setReminderPlanEnabled,
  setSetting,
} from './src/database/workoutDatabase';
import type {
  DailyWorkoutPlan,
  DayActivity,
  Exercise,
  ExerciseMastery,
  MuscleActivityCounts,
  NewDailyWorkoutPlan,
  NewExercise,
  RecoveryCheckIn,
  RecoveryEnergyLevel,
  RecoveryPainLevel,
  NewReminderPlan,
  OnboardingAssessment,
  ReminderPlan,
  SessionLog,
} from './src/models';
import {AccountScreen} from './src/screens/AccountScreen';
import {CelebrationScreen} from './src/screens/CelebrationScreen';
import {DailyPlansScreen} from './src/screens/DailyPlansScreen';
import {HomeScreen} from './src/screens/HomeScreen';
import {LeaderboardScreen} from './src/screens/LeaderboardScreen';
import {LibraryScreen} from './src/screens/LibraryScreen';
import {OnboardingAssessmentScreen} from './src/screens/OnboardingAssessmentScreen';
import {RemindersScreen} from './src/screens/RemindersScreen';
import type {SessionResult} from './src/screens/SessionScreen';
import {SessionScreen} from './src/screens/SessionScreen';
import {StatsScreen} from './src/screens/StatsScreen';
import {AuthProvider, useAuth} from './src/auth/AuthContext';
import {
  dailyPlanCreationAccess,
  premiumFeatureAccess,
  PremiumProvider,
  usePremium,
} from './src/services/premium';
import {
  buildAdaptiveWeeklyPlan,
  buildTodaysCoach,
  type RecoveryCheckIn as CoachRecoveryCheckIn,
} from './src/services/coach';
import {buildGamificationSummary} from './src/services/gamification';
import {
  ONBOARDING_ASSESSMENT_KEY,
  assessmentSummary,
  parseOnboardingAssessment,
  serializeOnboardingAssessment,
} from './src/services/onboarding';
import {
  buildWorkoutSyncPayload,
  flushPendingWorkoutSync,
  syncWorkoutData,
} from './src/services/api/syncApi';
import {millisUntilNextReminder} from './src/services/scheduler';
import {
  ensureNotificationPermission,
  getInitialWorkoutRequest,
  isNotificationSupportAvailable,
  rescheduleReminders,
  scheduleDailyWorkoutPlans,
  subscribeToWorkoutNotificationOpens,
} from './src/services/notifications';
import {
  computeStreak,
  scoreForSession,
  toLocalDateKey,
  weeklyScore,
  weekOverview,
  xpForSession,
} from './src/services/stats';
import {
  initializeAdsAndConsent,
  isRewardedReady,
  maybeShowInterstitial,
  showRewardedAd,
} from './src/services/ads';
import {colors, spacing} from './src/theme';

type Tab =
  | 'Home'
  | 'Plans'
  | 'Library'
  | 'Reminders'
  | 'Stats'
  | 'Leaderboards';

type Celebration = {
  exerciseId: string;
  exerciseName: string;
  xp: number;
  bonus: boolean;
  score: number;
  streak: number;
  todayCompleted: number;
  sessionId: string | null;
  canDoubleXp: boolean;
};

type Route =
  | {name: 'tabs'}
  | {name: 'session'; exercise: Exercise; durationSeconds?: number}
  | {name: 'celebration'; celebration: Celebration}
  | {name: 'account'};

const tabs: Array<{name: Tab; label: string; icon: string}> = [
  {name: 'Home', label: 'Home', icon: '🏠'},
  {name: 'Plans', label: 'Plan', icon: '📅'},
  {name: 'Library', label: 'Library', icon: '💪'},
  {name: 'Reminders', label: 'Alerts', icon: '⏰'},
  {name: 'Stats', label: 'Stats', icon: '📊'},
  {name: 'Leaderboards', label: 'Ranks', icon: '🏆'},
];

const DAILY_GOAL_KEY = 'dailyGoal';
const DEFAULT_DAILY_GOAL = 3;
const MIN_LOGGABLE_QUIT_SECONDS = 15;

function toCoachRecoveryCheckIn(
  checkIn: RecoveryCheckIn | null | undefined,
): CoachRecoveryCheckIn | null {
  if (!checkIn) {
    return null;
  }

  return {
    energyLevel:
      checkIn.energyLevel === 'tired'
        ? 'low'
        : checkIn.energyLevel === 'better'
        ? 'high'
        : 'okay',
    sorenessLevel:
      checkIn.painLevel === 'pain' ? 5 : checkIn.painLevel === 'mild' ? 2 : 0,
    painAreas: [],
    completedAt: checkIn.createdAt,
  };
}

const EMPTY_MUSCLE_COUNTS: MuscleActivityCounts = {
  chest: 0,
  back: 0,
  shoulders: 0,
  biceps: 0,
  triceps: 0,
  core: 0,
  glutes: 0,
  quadriceps: 0,
  hamstrings: 0,
  calves: 0,
  hip_flexors: 0,
  adductors: 0,
  abductors: 0,
  forearms: 0,
  mobility: 0,
  cardio: 0,
  full_body: 0,
};

function AppContent(): JSX.Element {
  const {status: authStatus, account} = useAuth();
  const premium = usePremium();
  const adsRemoved = premium.isPremium;
  const [route, setRoute] = useState<Route>({name: 'tabs'});
  const [activeTab, setActiveTab] = useState<Tab>('Home');
  const [isLoading, setIsLoading] = useState(true);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [plans, setPlans] = useState<ReminderPlan[]>([]);
  const [dailyPlans, setDailyPlans] = useState<DailyWorkoutPlan[]>([]);
  const [muscleCounts, setMuscleCounts] =
    useState<MuscleActivityCounts>(EMPTY_MUSCLE_COUNTS);
  const [recentSessions, setRecentSessions] = useState<SessionLog[]>([]);
  const [exerciseMastery, setExerciseMastery] = useState<ExerciseMastery[]>([]);
  const [recoveryCheckIns, setRecoveryCheckIns] = useState<RecoveryCheckIn[]>(
    [],
  );
  const [dayActivity, setDayActivity] = useState<DayActivity[]>([]);
  const [totalXp, setTotalXp] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(DEFAULT_DAILY_GOAL);
  const [onboardingAssessment, setOnboardingAssessment] =
    useState<OnboardingAssessment | null>(null);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const [firstRunPlanReady, setFirstRunPlanReady] = useState(false);

  const todayKey = toLocalDateKey(new Date(clockTick));
  const todayCompleted =
    dayActivity.find(day => day.logDate === todayKey)?.completedCount ?? 0;
  const streak = computeStreak(dayActivity, todayKey);
  const week = useMemo(
    () => weekOverview(dayActivity, todayKey),
    [dayActivity, todayKey],
  );
  const totalSessions = dayActivity.reduce(
    (sum, day) => sum + day.completedCount,
    0,
  );
  const totalMinutes = Math.round(
    dayActivity.reduce((sum, day) => sum + day.activeSeconds, 0) / 60,
  );
  const totalScore = dayActivity.reduce((sum, day) => sum + day.score, 0);
  const weekScore = weeklyScore(dayActivity, todayKey);
  const nextReminderMs = useMemo(
    () => millisUntilNextReminder(plans, new Date(clockTick)),
    [plans, clockTick],
  );
  const latestRecoveryCheckIn = recoveryCheckIns[0] ?? null;
  const coachRecoveryCheckIn = useMemo(
    () => toCoachRecoveryCheckIn(latestRecoveryCheckIn),
    [latestRecoveryCheckIn],
  );
  const advancedCoachAccess = useMemo(
    () =>
      premiumFeatureAccess({
        isPremium: premium.isPremium,
        feature: 'advanced-coach',
      }),
    [premium.isPremium],
  );
  const adaptiveProgressionAccess = useMemo(
    () =>
      premiumFeatureAccess({
        isPremium: premium.isPremium,
        feature: 'adaptive-progression',
      }),
    [premium.isPremium],
  );
  const deepStatsAccess = useMemo(
    () =>
      premiumFeatureAccess({
        isPremium: premium.isPremium,
        feature: 'deep-stats',
      }),
    [premium.isPremium],
  );
  const todaysCoach = useMemo(
    () =>
      buildTodaysCoach({
        todayKey,
        dailyGoal,
        todayCompleted,
        exercises,
        dailyPlans,
        recentSessions,
        onboardingAssessment,
        recoveryCheckIn: coachRecoveryCheckIn,
      }),
    [
      todayKey,
      dailyGoal,
      todayCompleted,
      exercises,
      dailyPlans,
      recentSessions,
      onboardingAssessment,
      coachRecoveryCheckIn,
    ],
  );

  const gamification = useMemo(
    () =>
      buildGamificationSummary({
        streak,
        totalXp,
        totalSessions,
        totalMinutes,
        todayCompleted,
        dailyGoal,
        recentSessions,
        dayActivity,
      }),
    [
      streak,
      totalXp,
      totalSessions,
      totalMinutes,
      todayCompleted,
      dailyGoal,
      recentSessions,
      dayActivity,
    ],
  );
  const suggestions = useMemo(() => {
    const targetLevel = onboardingAssessment?.level;
    const safe = exercises.filter(exercise => {
      if (!targetLevel) {
        return true;
      }
      if (targetLevel === 'beginner') {
        return exercise.difficultyLevel !== 'advanced';
      }
      return true;
    });
    return (safe.length > 0 ? safe : exercises).slice(0, 3);
  }, [exercises, onboardingAssessment]);

  const refreshActivity = useCallback(async () => {
    const [activity, sessions, xp, muscles, mastery, recovery] =
      await Promise.all([
        getDayActivity(),
        getRecentSessions(),
        getTotalXp(),
        getMuscleActivityCounts(),
        getExerciseMastery(),
        getRecentRecoveryCheckIns(),
      ]);
    setDayActivity(activity);
    setRecentSessions(sessions);
    setTotalXp(xp);
    setMuscleCounts(muscles);
    setExerciseMastery(mastery);
    setRecoveryCheckIns(recovery);
    return {activity, sessions, xp, muscles, mastery, recovery};
  }, []);

  const requestWorkoutSync = useCallback(
    async (overrides?: {
      activity?: DayActivity[];
      sessions?: SessionLog[];
      mastery?: ExerciseMastery[];
      recovery?: RecoveryCheckIn[];
      plans?: DailyWorkoutPlan[];
      goal?: number;
      assessment?: OnboardingAssessment | null;
    }) => {
      const payload = buildWorkoutSyncPayload({
        account,
        dailyGoal: overrides?.goal ?? dailyGoal,
        onboardingAssessment:
          overrides?.assessment !== undefined
            ? overrides.assessment
            : onboardingAssessment,
        dayActivity: overrides?.activity ?? dayActivity,
        recentSessions: overrides?.sessions ?? recentSessions,
        exerciseMastery: overrides?.mastery ?? exerciseMastery,
        recoveryCheckIns: overrides?.recovery ?? recoveryCheckIns,
        dailyPlans: overrides?.plans ?? dailyPlans,
      });

      await syncWorkoutData(payload);
    },
    [
      account,
      dailyGoal,
      onboardingAssessment,
      dayActivity,
      recentSessions,
      exerciseMastery,
      recoveryCheckIns,
      dailyPlans,
    ],
  );

  const startExercise = useCallback(
    (exercise: Exercise, durationSeconds?: number) => {
      setRoute({name: 'session', exercise, durationSeconds});
    },
    [],
  );

  const startExerciseById = useCallback(
    (
      exerciseId: string,
      available: Exercise[],
      durationSeconds?: number | null,
    ) => {
      const exercise = available.find(item => item.id === exerciseId);

      if (exercise) {
        setRoute({
          name: 'session',
          exercise,
          durationSeconds: durationSeconds ?? undefined,
        });
      }
    },
    [],
  );

  useEffect(() => {
    let isMounted = true;

    async function bootstrap() {
      try {
        await initializeDatabase();
        await seedInitialWorkoutData();

        const [
          exerciseList,
          planList,
          dailyPlanList,
          goalSetting,
          onboardingSetting,
        ] = await Promise.all([
          getExercises(),
          getReminderPlans(),
          getDailyWorkoutPlans(),
          getSetting(DAILY_GOAL_KEY),
          getSetting(ONBOARDING_ASSESSMENT_KEY),
        ]);

        if (!isMounted) {
          return;
        }

        setExercises(exerciseList);
        setPlans(planList);
        setDailyPlans(dailyPlanList);
        setDailyGoal(
          goalSetting ? Number.parseInt(goalSetting, 10) : DEFAULT_DAILY_GOAL,
        );
        setOnboardingAssessment(parseOnboardingAssessment(onboardingSetting));

        await refreshActivity();
        setDatabaseError(null);
        setIsLoading(false);

        // Keep the pending-notification horizon fresh on every launch.
        await rescheduleReminders(planList, exerciseList);
        await scheduleDailyWorkoutPlans(dailyPlanList, exerciseList);

        // A reminder tap may have cold-started the app — jump into the session.
        const initialRequest = await getInitialWorkoutRequest();

        if (isMounted && initialRequest) {
          startExerciseById(
            initialRequest.exerciseId,
            exerciseList,
            initialRequest.durationSeconds,
          );
        }
      } catch (error) {
        if (isMounted) {
          setDatabaseError(
            error instanceof Error
              ? error.message
              : 'Unable to open your workout library',
          );
          setIsLoading(false);
        }
      }
    }

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, [refreshActivity, startExerciseById]);

  useEffect(() => {
    if (premium.status === 'free') {
      initializeAdsAndConsent();
    }
  }, [premium.status]);

  useEffect(() => {
    if (authStatus !== 'signedIn' || isLoading) {
      return;
    }

    flushPendingWorkoutSync()
      .then(result => {
        if (!result || result.status === 'queued') {
          return requestWorkoutSync();
        }
        return undefined;
      })
      .catch(() => undefined);
  }, [authStatus, isLoading, requestWorkoutSync]);

  useEffect(() => {
    const unsubscribe = subscribeToWorkoutNotificationOpens(request => {
      startExerciseById(request.exerciseId, exercises, request.durationSeconds);
    });

    return unsubscribe;
  }, [exercises, startExerciseById]);

  useEffect(() => {
    const ticker = setInterval(() => setClockTick(Date.now()), 30000);
    return () => clearInterval(ticker);
  }, []);

  function startRandomExercise() {
    if (exercises.length === 0) {
      return;
    }

    startExercise(exercises[Math.floor(Math.random() * exercises.length)]);
  }

  async function handleSessionFinish(result: SessionResult) {
    const now = new Date();
    const award = xpForSession(result.actualSeconds);
    const score = scoreForSession(result.actualSeconds);
    let sessionId: string | null = null;

    try {
      const logged = await logSession({
        exerciseId: result.exercise.id,
        exerciseName: result.exercise.name,
        plannedSeconds: result.plannedSeconds,
        actualSeconds: result.actualSeconds,
        xp: award.xp,
        score,
        status: 'completed',
        startedAt: new Date(
          now.getTime() - result.actualSeconds * 1000,
        ).toISOString(),
        completedAt: now.toISOString(),
        logDate: toLocalDateKey(now),
      });
      sessionId = logged.id;
      await recordExerciseMastery({
        exerciseId: result.exercise.id,
        actualSeconds: result.actualSeconds,
        completedAt: logged.completedAt,
        clean: true,
      });
      const refreshed = await refreshActivity();
      await requestWorkoutSync({
        activity: refreshed.activity,
        sessions: refreshed.sessions,
        mastery: refreshed.mastery,
      });
    } catch {
      // A failed write shouldn't stop the celebration — the session happened.
    }

    const activity = await getDayActivity().catch(() => dayActivity);
    const key = toLocalDateKey(now);
    const completedToday =
      activity.find(day => day.logDate === key)?.completedCount ?? 1;

    setRoute({
      name: 'celebration',
      celebration: {
        exerciseId: result.exercise.id,
        exerciseName: result.exercise.name,
        xp: award.xp,
        bonus: award.bonus,
        score,
        streak: computeStreak(activity, key),
        todayCompleted: completedToday,
        sessionId,
        // Only offer the opt-in "double XP" reward when an ad is actually loaded
        // and the user hasn't gone ad-free — never make them wait on a spinner.
        canDoubleXp: sessionId != null && isRewardedReady({adsRemoved}),
      },
    });
  }

  async function handleSessionQuit(result: SessionResult) {
    setRoute({name: 'tabs'});

    if (result.actualSeconds < MIN_LOGGABLE_QUIT_SECONDS) {
      return;
    }

    const now = new Date();

    try {
      await logSession({
        exerciseId: result.exercise.id,
        exerciseName: result.exercise.name,
        plannedSeconds: result.plannedSeconds,
        actualSeconds: result.actualSeconds,
        xp: 0,
        score: 0,
        status: 'stopped',
        startedAt: new Date(
          now.getTime() - result.actualSeconds * 1000,
        ).toISOString(),
        completedAt: now.toISOString(),
        logDate: toLocalDateKey(now),
      });
      const refreshed = await refreshActivity();
      await requestWorkoutSync({
        activity: refreshed.activity,
        sessions: refreshed.sessions,
      });
    } catch {
      // Best-effort logging on quit.
    }
  }

  async function handleCreateExercise(exercise: NewExercise) {
    await createExercise(exercise);
    setExercises(await getExercises());
  }

  async function handleSavePlan(plan: NewReminderPlan) {
    await ensureNotificationPermission();
    await saveReminderPlan(plan);
    const updatedPlans = await getReminderPlans();
    setPlans(updatedPlans);
    await rescheduleReminders(updatedPlans, exercises);
    await scheduleDailyWorkoutPlans(dailyPlans, exercises);
  }

  async function handleTogglePlan(id: string, enabled: boolean) {
    await setReminderPlanEnabled(id, enabled);
    const updatedPlans = await getReminderPlans();
    setPlans(updatedPlans);
    await rescheduleReminders(updatedPlans, exercises);
    await scheduleDailyWorkoutPlans(dailyPlans, exercises);
  }

  async function handleDeletePlan(id: string) {
    await deleteReminderPlan(id);
    const updatedPlans = await getReminderPlans();
    setPlans(updatedPlans);
    await rescheduleReminders(updatedPlans, exercises);
    await scheduleDailyWorkoutPlans(dailyPlans, exercises);
  }

  async function refreshAllNotifications(
    updatedDailyPlans: DailyWorkoutPlan[],
  ) {
    await rescheduleReminders(plans, exercises);
    await scheduleDailyWorkoutPlans(updatedDailyPlans, exercises);
  }

  async function handleSaveDailyPlan(
    plan: NewDailyWorkoutPlan & {id?: string},
  ) {
    const access = dailyPlanCreationAccess({
      isSignedIn: authStatus === 'signedIn',
      isPremium: premium.isPremium,
      existingPlanCount: dailyPlans.length,
      isEditing:
        plan.id !== undefined ||
        dailyPlans.some(existing => existing.dateKey === plan.dateKey),
    });
    if (!access.allowed) {
      throw new Error(
        access.reason === 'account-required'
          ? 'Create an account to add more than two custom workouts.'
          : 'WorkoutPal Premium is required for more than two custom workouts.',
      );
    }
    if (plan.enabled) {
      await ensureNotificationPermission();
    }
    await saveDailyWorkoutPlan(plan);
    const updated = await getDailyWorkoutPlans();
    setDailyPlans(updated);
    await refreshAllNotifications(updated);
    await requestWorkoutSync({plans: updated});
  }

  async function handleDeleteDailyPlan(id: string) {
    await deleteDailyWorkoutPlan(id);
    const updated = await getDailyWorkoutPlans();
    setDailyPlans(updated);
    await refreshAllNotifications(updated);
    await requestWorkoutSync({plans: updated});
  }

  async function handleGenerateAdaptiveWeek() {
    const weeklyPlans = buildAdaptiveWeeklyPlan({
      todayKey,
      exercises,
      dayActivity,
      recentSessions,
      existingPlans: dailyPlans,
      onboardingAssessment,
      recoveryCheckIn: coachRecoveryCheckIn,
    });

    if (weeklyPlans.length === 0) {
      return;
    }

    await ensureNotificationPermission();

    for (const plan of weeklyPlans) {
      await saveDailyWorkoutPlan(plan);
    }

    const updated = await getDailyWorkoutPlans();
    setDailyPlans(updated);
    await refreshAllNotifications(updated);
    await requestWorkoutSync({plans: updated});
  }

  async function handleChangeDailyGoal(goal: number) {
    setDailyGoal(goal);
    await setSetting(DAILY_GOAL_KEY, String(goal));
    await requestWorkoutSync({goal});
  }

  async function handleCompleteOnboarding(assessment: OnboardingAssessment) {
    setOnboardingAssessment(assessment);
    const recommendedGoal =
      assessment.timeAvailability <= 2
        ? 2
        : assessment.level === 'advanced'
        ? 4
        : 3;
    setDailyGoal(recommendedGoal);
    await Promise.all([
      setSetting(
        ONBOARDING_ASSESSMENT_KEY,
        serializeOnboardingAssessment(assessment),
      ),
      setSetting(DAILY_GOAL_KEY, String(recommendedGoal)),
    ]);

    const firstWeek = buildAdaptiveWeeklyPlan({
      todayKey,
      exercises,
      dayActivity,
      recentSessions,
      existingPlans: dailyPlans,
      onboardingAssessment: assessment,
      recoveryCheckIn: coachRecoveryCheckIn,
    });

    for (const plan of firstWeek) {
      await saveDailyWorkoutPlan(plan);
    }

    const updatedPlans = await getDailyWorkoutPlans();
    setDailyPlans(updatedPlans);
    setFirstRunPlanReady(firstWeek.length > 0);
    await refreshAllNotifications(updatedPlans);
    await requestWorkoutSync({
      goal: recommendedGoal,
      assessment,
      plans: updatedPlans,
    });
  }

  // Opt-in rewarded ad on the celebration screen: watch to double this session's
  // XP. Returns the new XP total to display, or null if the reward wasn't earned.
  async function handleDoubleXp(
    sessionId: string | null,
    baseXp: number,
  ): Promise<number | null> {
    const earned = await showRewardedAd({adsRemoved});

    if (!earned) {
      return null;
    }

    if (sessionId) {
      try {
        await incrementSessionXp(sessionId, baseXp);
        const refreshed = await refreshActivity();
        await requestWorkoutSync({
          activity: refreshed.activity,
          sessions: refreshed.sessions,
        });
      } catch {
        // The on-screen reward still stands even if persistence hiccups.
      }
    }

    return baseXp * 2;
  }

  async function handleRecoveryCheckIn(input: {
    sessionId: string | null;
    exerciseId: string;
    painLevel: RecoveryPainLevel;
    energyLevel: RecoveryEnergyLevel;
  }): Promise<void> {
    if (!input.sessionId) {
      return;
    }

    await saveRecoveryCheckIn({
      sessionId: input.sessionId,
      exerciseId: input.exerciseId,
      painLevel: input.painLevel,
      energyLevel: input.energyLevel,
      notes: null,
    });
    const refreshed = await refreshActivity();
    await requestWorkoutSync({
      activity: refreshed.activity,
      sessions: refreshed.sessions,
      mastery: refreshed.mastery,
      recovery: refreshed.recovery,
    });
  }

  if (route.name === 'session') {
    return (
      <SafeAreaView style={styles.appContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={colors.background}
        />
        <SessionScreen
          exercise={route.exercise}
          plannedSecondsOverride={route.durationSeconds}
          onFinish={handleSessionFinish}
          onQuit={handleSessionQuit}
        />
      </SafeAreaView>
    );
  }

  if (route.name === 'celebration') {
    const {celebration} = route;

    return (
      <SafeAreaView style={styles.appContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={colors.background}
        />
        <CelebrationScreen
          exerciseName={celebration.exerciseName}
          xp={celebration.xp}
          bonus={celebration.bonus}
          score={celebration.score}
          streak={celebration.streak}
          todayCompleted={celebration.todayCompleted}
          dailyGoal={dailyGoal}
          onDoubleXp={
            celebration.canDoubleXp
              ? () => handleDoubleXp(celebration.sessionId, celebration.xp)
              : undefined
          }
          onRecoveryCheckIn={input =>
            handleRecoveryCheckIn({
              ...input,
              sessionId: celebration.sessionId,
              exerciseId: celebration.exerciseId,
            })
          }
          onContinue={async () => {
            // The Duolingo beat: the interstitial plays after the reward screen,
            // on the way back home — capped and grace-gated inside the service.
            await maybeShowInterstitial({
              adsRemoved,
              completedSessions: totalSessions,
            });
            setRoute({name: 'tabs'});
          }}
        />
      </SafeAreaView>
    );
  }

  if (route.name === 'account') {
    return (
      <SafeAreaView style={styles.appContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={colors.background}
        />
        <AccountScreen
          onClose={() => setRoute({name: 'tabs'})}
          streak={streak}
          totalScore={totalScore}
        />
      </SafeAreaView>
    );
  }

  if (!isLoading && !onboardingAssessment) {
    return (
      <SafeAreaView style={styles.appContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={colors.background}
        />
        <OnboardingAssessmentScreen onComplete={handleCompleteOnboarding} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.appContainer}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {isLoading ? (
        <View style={styles.loadingState}>
          <Text style={styles.loadingBrand}>WorkoutPal</Text>
          <Text style={styles.loadingText}>Warming up…</Text>
        </View>
      ) : (
        <View style={styles.screenContainer}>
          {databaseError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{databaseError}</Text>
            </View>
          ) : null}

          {activeTab === 'Home' ? (
            <HomeScreen
              streak={streak}
              totalXp={totalXp}
              todayCompleted={todayCompleted}
              dailyGoal={dailyGoal}
              nextReminderMs={nextReminderMs}
              hasReminderPlans={plans.length > 0}
              suggestions={suggestions}
              todaysCoach={todaysCoach}
              gamification={gamification}
              advancedCoachAccess={advancedCoachAccess}
              firstRunPlanReady={firstRunPlanReady}
              assessmentSummary={
                onboardingAssessment
                  ? assessmentSummary(onboardingAssessment)
                  : null
              }
              accountName={account?.displayName ?? null}
              onStartRandom={startRandomExercise}
              onStartExercise={startExercise}
              onStartCoach={() => {
                if (todaysCoach.exercise) {
                  startExercise(
                    todaysCoach.exercise,
                    todaysCoach.durationSeconds,
                  );
                }
              }}
              onOpenPlans={() => {
                setFirstRunPlanReady(false);
                setActiveTab('Plans');
              }}
              onGoToReminders={() => setActiveTab('Reminders')}
              onOpenAccount={() => setRoute({name: 'account'})}
            />
          ) : activeTab === 'Plans' ? (
            <DailyPlansScreen
              todayKey={todayKey}
              plans={dailyPlans}
              exercises={exercises}
              muscleCounts={muscleCounts}
              isSignedIn={authStatus === 'signedIn'}
              isPremium={premium.isPremium}
              adaptiveAccess={adaptiveProgressionAccess}
              onOpenAccount={() => setRoute({name: 'account'})}
              onSavePlan={handleSaveDailyPlan}
              onDeletePlan={handleDeleteDailyPlan}
              onGenerateAdaptiveWeek={handleGenerateAdaptiveWeek}
              onStartExercise={(exercise, durationSeconds) =>
                startExercise(exercise, durationSeconds)
              }
            />
          ) : activeTab === 'Library' ? (
            <LibraryScreen
              exercises={exercises}
              mastery={exerciseMastery}
              onStartExercise={startExercise}
              onCreateExercise={handleCreateExercise}
            />
          ) : activeTab === 'Reminders' ? (
            <RemindersScreen
              plans={plans}
              exercises={exercises}
              notificationsAvailable={isNotificationSupportAvailable()}
              onSavePlan={handleSavePlan}
              onTogglePlan={handleTogglePlan}
              onDeletePlan={handleDeletePlan}
            />
          ) : activeTab === 'Stats' ? (
            <StatsScreen
              todayKey={todayKey}
              streak={streak}
              totalXp={totalXp}
              totalScore={totalScore}
              totalSessions={totalSessions}
              totalMinutes={totalMinutes}
              week={week}
              dayActivity={dayActivity}
              recentSessions={recentSessions}
              dailyGoal={dailyGoal}
              gamification={gamification}
              deepStatsAccess={deepStatsAccess}
              signedIn={authStatus === 'signedIn'}
              onChangeDailyGoal={handleChangeDailyGoal}
              onOpenLeaderboard={() => setActiveTab('Leaderboards')}
            />
          ) : (
            <LeaderboardScreen
              signedIn={authStatus === 'signedIn'}
              accountName={account?.displayName ?? null}
              weekScore={weekScore}
              totalScore={totalScore}
              onOpenAccount={() => setRoute({name: 'account'})}
            />
          )}
        </View>
      )}

      <View style={styles.tabBar}>
        {tabs.map(tab => {
          const isActive = activeTab === tab.name;

          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityLabel={`${tab.name} tab`}
              accessibilityState={{selected: isActive}}
              onPress={() => setActiveTab(tab.name)}
              style={[styles.tabItem, isActive && styles.tabItemActive]}>
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    backgroundColor: colors.background,
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
  loadingState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  loadingBrand: {
    color: colors.primary,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
    marginBottom: spacing.sm,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
  errorBanner: {
    backgroundColor: colors.redSoft,
    borderColor: colors.red,
    borderRadius: 12,
    borderWidth: 2,
    margin: spacing.lg,
    padding: spacing.md,
  },
  errorBannerText: {
    color: colors.redEdge,
    fontSize: 13,
    fontWeight: '700',
  },
  tabBar: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    borderTopWidth: 2,
    flexDirection: 'row',
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
  },
  tabItem: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: 12,
    borderWidth: 2,
    flex: 1,
    paddingVertical: 6,
  },
  tabItemActive: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
  },
  tabIcon: {
    fontSize: 20,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  tabLabelActive: {
    color: colors.blueEdge,
  },
});

function App(): JSX.Element {
  return (
    <AuthProvider>
      <PremiumProvider>
        <AppContent />
      </PremiumProvider>
    </AuthProvider>
  );
}

export default App;
