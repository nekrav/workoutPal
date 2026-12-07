export const WALKTHROUGH_COMPLETED_KEY = 'walkthrough.completed.v1';

export type WalkthroughTarget =
  | 'Home'
  | 'Plans'
  | 'Library'
  | 'Reminders'
  | 'Stats'
  | 'Leaderboards';

export type WalkthroughStep = {
  target: WalkthroughTarget;
  eyebrow: string;
  icon: string;
  title: string;
  body: string;
  tip: string;
};

export const walkthroughSteps: WalkthroughStep[] = [
  {
    target: 'Home',
    eyebrow: 'Your movement companion',
    icon: '👋',
    title: 'Welcome to RepBreak',
    body: 'Take the full tour in about a minute. We’ll visit every part of the app and show how short movement breaks become a routine.',
    tip: 'Your fitness assessment already personalizes today’s coach, goals, and first weekly plan.',
  },
  {
    target: 'Home',
    eyebrow: 'Home & guided sessions',
    icon: '▶️',
    title: 'Start a guided break',
    body: 'Use Today’s Coach, a quick pick, or Surprise me. Every session includes a timer and clear exercise steps, then logs XP, points, streak progress, and a recovery check-in.',
    tip: 'The gold Start a break button is the fastest way to move right now.',
  },
  {
    target: 'Plans',
    eyebrow: 'Daily planning',
    icon: '📅',
    title: 'Build your daily plan',
    body: 'Choose exercises, duration, sets, the first start time, reminder window, and interval. Run the plan once or every day with sound on or silent notifications.',
    tip: 'RepBreak randomizes prompts across the day while preserving every set you requested.',
  },
  {
    target: 'Library',
    eyebrow: 'Exercise library',
    icon: '💪',
    title: 'Explore your exercise library',
    body: 'Search and filter built-in movements, review instructions and muscle groups, start any exercise immediately, or add your own custom movement.',
    tip: 'Mastery grows when you complete the same movement cleanly and consistently.',
  },
  {
    target: 'Reminders',
    eyebrow: 'Flexible alerts',
    icon: '⏰',
    title: 'Schedule movement reminders',
    body: 'Create recurring reminder windows for selected weekdays. Pick a fixed exercise or let RepBreak choose randomly, then pause or edit the schedule whenever work changes.',
    tip: 'Notification permission is requested only when you save a reminder that needs it.',
  },
  {
    target: 'Stats',
    eyebrow: 'Progress & goals',
    icon: '📊',
    title: 'Track progress that matters',
    body: 'Follow active minutes, completed sessions, XP, points, streaks, weekly consistency, recent activity, badges, and exercise mastery in one place.',
    tip: 'Adjust your daily break goal here when you want a lighter or more ambitious day.',
  },
  {
    target: 'Leaderboards',
    eyebrow: 'Rankings & account',
    icon: '🏆',
    title: 'Compete and sync',
    body: 'Ranks turn active minutes into points. An optional account adds leaderboard participation and synced progress; the profile button on Home manages sign-in, premium, and account details.',
    tip: 'RepBreak remains fully usable without an account.',
  },
  {
    target: 'Home',
    eyebrow: 'Tour complete',
    icon: '🚀',
    title: "You're ready to move",
    body: 'Use the bottom tabs to jump anywhere. Start small, let reminders create consistency, and check Stats when you want to see the progress adding up.',
    tip: 'Local administrators can replay this walkthrough from the account screen at any time.',
  },
];
