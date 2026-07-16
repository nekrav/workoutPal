# WorkoutPal 💪

Movement breaks for desk workers, made as easy as a Duolingo lesson.

Schedule short exercise reminders across your workday (every hour, 9–5, weekdays — whatever fits). When one fires, tap the notification and you land straight in a guided, timed session: the exercise name, what it helps with, step-by-step instructions, and a big countdown. When the timer ends (or you tap **I did it!**), the session is logged automatically and you earn XP, keep your streak alive, and fill your daily goal.

## The loop

1. **⏰ Reminder fires** — "Time to move! Push-Up • 3 min — tap to start"
2. **▶ Session opens** — lesson-style screen: progress bar, guided steps, countdown
3. **✅ Auto-logged** — celebration screen with XP, streak, and daily-goal progress

## Features

- **Reminder plans** — interval (30 min–2 h), work-hours window, weekdays, random move or a pinned favorite
- **Guided sessions** — pause/resume, step highlighting, auto-complete with vibration
- **Gamification** — XP with occasional lucky doubles, day streaks, daily break goal, 7-day week view
- **Library** — 100 seeded bodyweight exercises with search and muscle-group filters, plus your own custom moves
- **Local-first** — everything lives in SQLite on-device; no account, no network

## Running it

```bash
npm install

# iOS
cd ios && pod install && cd ..
npm run ios

# Android
npm run android
```

> **Note:** notifications use [Notifee](https://notifee.app) (a native module). After the first `npm install` you must rebuild the app (`pod install` + `npm run ios`, or a fresh `npm run android`) — a Metro-only reload is not enough. The app runs fine without the rebuild; reminders just stay silent and the Reminders tab will tell you.

## Architecture

```
App.tsx                     — root: routing (tabs / session / celebration), state, wiring
src/
  screens/                  — Home, Library, Reminders, Stats, Session, Celebration
  components/               — Button (3D tactile), ProgressBar, Pill, DailyGoalMeter, Confetti
  services/
    scheduler.ts            — pure occurrence math for reminder plans
    stats.ts                — pure streak / XP / week-overview logic
    notifications.ts        — Notifee wrapper (lazy-loaded, no-ops without the native module)
  database/workoutDatabase.ts — SQLite: exercises, workouts, session_logs, reminder_plans, app_settings
  data/bodyweightExercises.ts — seeded exercise library
  models/                   — shared types
```

Reminder scheduling works by materializing the next ~48 occurrences as local trigger notifications whenever the app opens or plans change, so reminders keep firing for days even if the app stays closed.

## Testing

```bash
npm test        # jest — app flows + pure logic
npx tsc --noEmit
npm run lint
```
