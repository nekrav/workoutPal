/**
 * RepBreak — movement breaks for desk workers, made as easy as a Duolingo
 * lesson: a reminder taps you on the shoulder, one tap starts a guided timed
 * exercise, and finishing logs the session, feeds your streak, and earns XP.
 * @format
 */

import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AppState,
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
  getWeeklyFocusSettings,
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
import {MusclePlanModal} from './src/components/MusclePlanModal';
import {
  appendMuscleExercise,
  parseWeeklyFocus,
  weekFocusKey,
} from './src/services/musclePlanning';
import {formatMuscleGroup} from './src/utils/format';
import type {MuscleGroup} from './src/models';
import {WalkthroughModal} from './src/components/WalkthroughModal';
import {NavigationIcon} from './src/components/NavigationIcon';
import {BrandMark} from './src/components/BrandMark';
import type {NavigationIconName} from './src/components/NavigationIcon';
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
import {isOfflineAdminAccountId} from './src/services/api/authApi';
import {PremiumProvider, usePremium} from './src/services/premium';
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
import {summarizePlannedMuscles} from './src/services/dailyPlans';
import {
  ensureNotificationPermission,
  getInitialWorkoutRequest,
  getLatestDisplayedWorkoutRequest,
  type WorkoutNotificationRequest,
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
  stopAds,
  initializeAdsAndConsent,
  isRewardedReady,
  maybeShowInterstitial,
  refreshAdsOnForeground,
  showRewardedAd,
} from './src/services/ads';
import {
  WALKTHROUGH_COMPLETED_KEY,
  walkthroughSteps,
} from './src/services/walkthrough';
import {
  ThemeProvider,
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
} from './src/theme';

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

const tabs: Array<{name: Tab; label: string; icon: NavigationIconName}> = [
  {name: 'Home', label: 'Home', icon: 'home'},
  {name: 'Plans', label: 'Plan', icon: 'plans'},
  {name: 'Library', label: 'Library', icon: 'library'},
  {name: 'Reminders', label: 'Alerts', icon: 'reminders'},
  {name: 'Stats', label: 'Stats', icon: 'stats'},
  {name: 'Leaderboards', label: 'Ranks', icon: 'ranks'},
];

const DAILY_GOAL_KEY = 'dailyGoal';
const LAUNCH_BACKGROUND = '#FFFBF8';
const LAUNCH_PLUM = '#33263B';
const LAUNCH_MUTED = '#6C5D6E';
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
  const {colors, mode} = useTheme();
  const styles = useThemedStyles(createStyles);
  const {status: authStatus, account} = useAuth();
  const premium = usePremium();
  const adsRemoved = premium.isPremium;
  const [route, setRoute] = useState<Route>({name: 'tabs'});
  const [reminderRequest, setReminderRequest] =
    useState<WorkoutNotificationRequest | null>(null);
  const reminderRevision = useRef(0);
  const [activeTab, setActiveTab] = useState<Tab>('Home');
  const [muscleSelection, setMuscleSelection] = useState<{
    group: MuscleGroup | null;
  } | null>(null);
  const [weeklyFocus, setWeeklyFocus] = useState<MuscleGroup[]>([]);
  const [weeklyFocusError, setWeeklyFocusError] = useState(false);
  const [focusDate, setFocusDate] = useState<string | undefined>();
  const [focusRevision, setFocusRevision] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [plans, setPlans] = useState<ReminderPlan[]>([]);
  const [dailyPlans, setDailyPlans] = useState<DailyWorkoutPlan[]>([]);
  const [muscleCounts, setMuscleCounts] =
    useState<MuscleActivityCounts>(EMPTY_MUSCLE_COUNTS);
  const [todayMuscleActivity, setTodayMuscleActivity] = useState<{
    dateKey: string;
    counts: MuscleActivityCounts | null;
    error: boolean;
  } | null>(null);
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
  const [walkthroughStepIndex, setWalkthroughStepIndex] = useState<
    number | null
  >(null);

  const remindedExercise =
    exercises.find(item => item.id === reminderRequest?.exerciseId) ?? null;
  const todayKey = toLocalDateKey(new Date(clockTick));
  const weeklyFocusKey = weekFocusKey(todayKey);
  useEffect(() => {
    if (isLoading) {
      return;
    }
    let current = true;
    setWeeklyFocus([]);
    setWeeklyFocusError(false);
    getSetting(weeklyFocusKey)
      .then(raw => {
        if (current) {
          setWeeklyFocus(parseWeeklyFocus(raw));
        }
      })
      .catch(() => {
        if (current) {
          setWeeklyFocusError(true);
        }
      });
    return () => {
      current = false;
    };
  }, [isLoading, weeklyFocusKey]);
  const weeklyFocusLabel = weeklyFocusError
    ? 'Weekly focus could not be loaded. Try again.'
    : weeklyFocus.map(formatMuscleGroup).join(', ');
  async function toggleWeeklyFocus(group: MuscleGroup) {
    const existing = parseWeeklyFocus(await getSetting(weeklyFocusKey));
    const next = existing.includes(group)
      ? existing.filter(item => item !== group)
      : [...existing, group];
    await setSetting(weeklyFocusKey, JSON.stringify(next));
    setWeeklyFocus(next);
    setWeeklyFocusError(false);
    await requestWorkoutSync();
  }
  async function addMuscleExercise(exercise: Exercise, day: string) {
    const latest = await getDailyWorkoutPlans();
    await handleSaveDailyPlan(appendMuscleExercise(latest, exercise, day));
    setFocusDate(day);
    setFocusRevision(value => value + 1);
    setActiveTab('Plans');
  }
  const plannedMuscleCounts = useMemo(
    () => summarizePlannedMuscles(dailyPlans, exercises, todayKey),
    [dailyPlans, exercises, todayKey],
  );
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
      const [
        allSessions,
        allRecovery,
        weeklyMuscleFocus,
        reminders,
        catalogue,
      ] = await Promise.all([
        getRecentSessions(-1),
        getRecentRecoveryCheckIns(-1),
        getWeeklyFocusSettings(),
        getReminderPlans(),
        getExercises(),
      ]);
      const payload = buildWorkoutSyncPayload({
        account,
        dailyGoal: overrides?.goal ?? dailyGoal,
        onboardingAssessment:
          overrides?.assessment !== undefined
            ? overrides.assessment
            : onboardingAssessment,
        dayActivity: overrides?.activity ?? dayActivity,
        recentSessions: allSessions,
        exerciseMastery: overrides?.mastery ?? exerciseMastery,
        recoveryCheckIns: allRecovery,
        weeklyMuscleFocus,
        reminders,
        exercises: catalogue,
        themeMode: mode,
        dailyPlans: overrides?.plans ?? dailyPlans,
      });

      await syncWorkoutData(payload);
    },
    [
      account,
      dailyGoal,
      onboardingAssessment,
      dayActivity,
      exerciseMastery,
      dailyPlans,
      mode,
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
          walkthroughSetting,
        ] = await Promise.all([
          getExercises(),
          getReminderPlans(),
          getDailyWorkoutPlans(),
          getSetting(DAILY_GOAL_KEY),
          getSetting(ONBOARDING_ASSESSMENT_KEY),
          getSetting(WALKTHROUGH_COMPLETED_KEY),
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
        const parsedOnboarding = parseOnboardingAssessment(onboardingSetting);
        setOnboardingAssessment(parsedOnboarding);
        if (parsedOnboarding && walkthroughSetting !== '1') {
          setActiveTab(walkthroughSteps[0].target);
          setWalkthroughStepIndex(0);
        }

        await refreshActivity();
        setDatabaseError(null);
        setIsLoading(false);

        // Keep the pending-notification horizon fresh on every launch.
        await rescheduleReminders(planList, exerciseList);
        await scheduleDailyWorkoutPlans(dailyPlanList, exerciseList);

        // A reminder opens Home; the user explicitly starts its exercise.
        const initialRequest = await getInitialWorkoutRequest();

        if (isMounted && initialRequest) {
          if (
            exerciseList.some(item => item.id === initialRequest.exerciseId)
          ) {
            setReminderRequest(
              current =>
                current ?? {...initialRequest, scheduledAt: Date.now()},
            );
            setActiveTab('Home');
          }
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
    if (premium.status !== 'free' || isLoading || !onboardingAssessment) {
      return;
    }
    if (AppState.currentState === 'active') {
      initializeAdsAndConsent({adsRemoved: false});
    }
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshAdsOnForeground({adsRemoved: false});
      }
    });
    return () => {
      subscription.remove();
      stopAds();
    };
  }, [premium.status, isLoading, onboardingAssessment]);

  useEffect(() => {
    if (authStatus !== 'signedIn' || isLoading) {
      return;
    }

    flushPendingWorkoutSync(account?.id)
      .then(result => {
        // Do not overwrite a rejected/conflicting queued snapshot with fresh timestamps.
        if (result?.status === 'queued') {
          return undefined;
        }
        return requestWorkoutSync();
      })
      .catch(() => undefined);
  }, [
    authStatus,
    isLoading,
    requestWorkoutSync,
    account?.id,
    plans,
    exercises,
  ]);

  useEffect(() => {
    const unsubscribe = subscribeToWorkoutNotificationOpens(
      request => {
        reminderRevision.current += 1;
        setReminderRequest({...request, scheduledAt: Date.now()});
        setActiveTab('Home');
        setRoute(current =>
          current.name === 'session' ? current : {name: 'tabs'},
        );
      },
      request => {
        reminderRevision.current += 1;
        setReminderRequest({
          ...request,
          scheduledAt: request.scheduledAt ?? Date.now(),
        });
      },
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (isLoading) {
      return;
    }
    let active = true;
    const revision = reminderRevision.current;
    getLatestDisplayedWorkoutRequest().then(request => {
      if (!active || !request || revision !== reminderRevision.current) {
        return;
      }
      if (!exercises.some(item => item.id === request.exerciseId)) {
        return;
      }
      setReminderRequest(current =>
        !current || (request.scheduledAt ?? 0) > (current.scheduledAt ?? 0)
          ? request
          : current,
      );
    });
    return () => {
      active = false;
    };
  }, [isLoading, clockTick, exercises]);

  useEffect(() => {
    const ticker = setInterval(() => setClockTick(Date.now()), 30000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setClockTick(Date.now());
      }
    });
    return () => {
      clearInterval(ticker);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (isLoading || activeTab !== 'Home') {
      return;
    }
    let current = true;
    setTodayMuscleActivity({dateKey: todayKey, counts: null, error: false});
    getMuscleActivityCounts(todayKey)
      .then(counts => {
        if (current) {
          setTodayMuscleActivity({dateKey: todayKey, counts, error: false});
        }
      })
      .catch(() => {
        if (current) {
          setTodayMuscleActivity({
            dateKey: todayKey,
            counts: null,
            error: true,
          });
        }
      });
    return () => {
      current = false;
    };
  }, [isLoading, activeTab, todayKey, recentSessions, exercises]);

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
    setActiveTab(walkthroughSteps[0].target);
    setWalkthroughStepIndex(0);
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
    quantity?: number | null;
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
      quantity: input.quantity,
      notes: null,
    });
    const refreshed = await refreshActivity();
    // Recovery is saved locally; a slow/offline server must not block returning Home.
    requestWorkoutSync({
      activity: refreshed.activity,
      sessions: refreshed.sessions,
      mastery: refreshed.mastery,
      recovery: refreshed.recovery,
    }).catch(() => undefined);
  }

  function showWalkthroughStep(index: number) {
    const step = walkthroughSteps[index];
    if (!step) {
      return;
    }

    setRoute({name: 'tabs'});
    setActiveTab(step.target);
    setWalkthroughStepIndex(index);
  }

  async function handleCompleteWalkthrough() {
    await setSetting(WALKTHROUGH_COMPLETED_KEY, '1');
    setWalkthroughStepIndex(null);
    setRoute({name: 'tabs'});
    setActiveTab('Home');
  }

  async function handleRestartWalkthrough() {
    await setSetting(WALKTHROUGH_COMPLETED_KEY, '0');
    showWalkthroughStep(0);
  }

  if (route.name === 'session') {
    return (
      <SafeAreaView style={styles.appContainer}>
        <StatusBar
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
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
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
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
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
          backgroundColor={colors.background}
        />
        <AccountScreen
          canRestartWalkthrough={isOfflineAdminAccountId(account?.id)}
          onClose={() => setRoute({name: 'tabs'})}
          onRestartWalkthrough={handleRestartWalkthrough}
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
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
          backgroundColor={colors.background}
        />
        <OnboardingAssessmentScreen onComplete={handleCompleteOnboarding} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.appContainer}>
      <StatusBar
        barStyle={
          isLoading
            ? 'dark-content'
            : mode === 'dark'
            ? 'light-content'
            : 'dark-content'
        }
        backgroundColor={isLoading ? LAUNCH_BACKGROUND : colors.background}
      />

      {isLoading ? (
        <View style={styles.loadingState}>
          <BrandMark size={144} />
          <Text style={styles.loadingBrand}>RepBreak</Text>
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
              remindedExercise={remindedExercise}
              remindedDurationSeconds={
                reminderRequest?.durationSeconds ?? undefined
              }
              onStartReminder={() => {
                if (remindedExercise) {
                  startExerciseById(
                    remindedExercise.id,
                    exercises,
                    reminderRequest?.durationSeconds,
                  );
                }
              }}
              onSelectMuscle={group => setMuscleSelection({group})}
              onOpenWeeklyFocus={() => setMuscleSelection({group: null})}
              weeklyFocusLabel={weeklyFocusLabel}
              todayMuscleCounts={
                todayMuscleActivity?.dateKey === todayKey
                  ? todayMuscleActivity.counts
                  : null
              }
              muscleMapError={
                todayMuscleActivity?.dateKey === todayKey &&
                todayMuscleActivity.error
              }
              plannedMuscleCounts={plannedMuscleCounts}
              streak={streak}
              totalXp={totalXp}
              todayCompleted={todayCompleted}
              dailyGoal={dailyGoal}
              todayKey={todayKey}
              nextReminderMs={nextReminderMs}
              hasReminderPlans={plans.length > 0}
              suggestions={suggestions}
              todaysCoach={todaysCoach}
              gamification={gamification}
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
              focusDate={focusDate}
              focusRevision={focusRevision}
              onSelectMuscle={group => setMuscleSelection({group})}
              onOpenWeeklyFocus={() => setMuscleSelection({group: null})}
              weeklyFocusLabel={weeklyFocusLabel}
              todayKey={todayKey}
              plans={dailyPlans}
              exercises={exercises}
              muscleCounts={muscleCounts}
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
              signedIn={authStatus === 'signedIn'}
              onChangeDailyGoal={handleChangeDailyGoal}
              onOpenLeaderboard={() => setActiveTab('Leaderboards')}
            />
          ) : (
            <LeaderboardScreen
              signedIn={authStatus === 'signedIn'}
              emailVerified={account?.emailVerified ?? false}
              accountName={account?.displayName ?? null}
              weekScore={weekScore}
              totalScore={totalScore}
              onOpenAccount={() => setRoute({name: 'account'})}
            />
          )}
        </View>
      )}

      <View testID="bottom-tab-bar" style={styles.tabBar}>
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
              <NavigationIcon name={tab.icon} active={isActive} />
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {muscleSelection ? (
        <MusclePlanModal
          initialGroup={muscleSelection.group}
          todayKey={todayKey}
          exercises={exercises}
          plans={dailyPlans}
          weeklyFocus={weeklyFocus}
          onToggleFocus={toggleWeeklyFocus}
          onAdd={addMuscleExercise}
          onClose={() => setMuscleSelection(null)}
        />
      ) : null}
      {walkthroughStepIndex !== null ? (
        <WalkthroughModal
          stepIndex={walkthroughStepIndex}
          onBack={() => showWalkthroughStep(walkthroughStepIndex - 1)}
          onNext={() => showWalkthroughStep(walkthroughStepIndex + 1)}
          onFinish={handleCompleteWalkthrough}
          onSkip={handleCompleteWalkthrough}
        />
      ) : null}
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    appContainer: {
      backgroundColor: colors.background,
      flex: 1,
    },
    screenContainer: {
      flex: 1,
    },
    loadingState: {
      alignItems: 'center',
      backgroundColor: LAUNCH_BACKGROUND,
      flex: 1,
      justifyContent: 'center',
    },
    loadingBrand: {
      color: LAUNCH_PLUM,
      fontSize: 34,
      fontWeight: '900',
      letterSpacing: -1,
      marginTop: 12,
      marginBottom: spacing.sm,
    },
    loadingText: {
      color: LAUNCH_MUTED,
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
      // The root SafeAreaView already reserves the home-indicator inset.
      paddingBottom: 0,
      paddingHorizontal: spacing.sm,
      paddingTop: 4,
    },
    tabItem: {
      alignItems: 'center',
      borderColor: 'transparent',
      borderRadius: 12,
      borderWidth: 2,
      flex: 1,
      minHeight: 48,
      justifyContent: 'center',
      paddingVertical: 4,
    },
    tabItemActive: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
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
    <ThemeProvider>
      <AuthProvider>
        <PremiumProvider>
          <AppContent />
        </PremiumProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
