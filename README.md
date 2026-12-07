# RepBreak 💪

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

# Launch advertising (iOS configured; release checklist remains)

RepBreak's iOS App ID and interstitial unit are configured for release. Android
remains on Google's sample App ID with an unconfigured release placement, so it
still fails closed. Debug builds use Google's official test units only. Code
configuration does not prove AdMob approval or guarantee live fill, and live ads
must never be clicked during verification.

The runtime order is:

1. Resolve the premium entitlement. Premium/ad-free users do not enter the ad
   flow.
2. Wait for onboarding to finish and for iOS to be foreground/active.
3. Refresh Google UMP consent and show a required form. Unknown/error states
   fail closed; `canRequestAds` must be true.
4. On iOS, read ATT and request it only while `notDetermined`. The OS owns the
   one-time prompt; denied/restricted choices are honored and never looped.
5. Initialize Google Mobile Ads and preload only after those gates. A request is
   personalized only when applicable UMP purposes are granted **and** ATT is
   authorized. Otherwise it explicitly requests non-personalized ads. There is
   no fingerprinting or alternate identifier fallback.
6. If UMP requires a privacy-options entry point, Account displays **Manage ad
   privacy choices** and rebuilds future requests after a change.

Interstitial grace/pacing is unchanged. Rewarded ads and the watch-ad reward UI
are disabled for launch; no rewarded unit ID is required or requested.

## AdMob checklist before any release publication

- [ ] Create/verify the AdMob publisher account and complete payments,
      identity/address, and policy setup. Do not ask the app code to create it.
- [ ] Add the iOS app using bundle ID `com.sarken.repbreak` and add the Android
      listing/package if Android will ship.
- [x] Configure the iOS **App ID** (`ca-app-pub-…~…`, not an ad-unit ID) in
      `app.json` and `ios/RepBreak/Info.plist`. The native build phase injects
      the `app.json` value into the built app and dSYM plists.
- [x] Configure the iOS interstitial **ad unit ID** (`ca-app-pub-…/…`) in
      `src/services/ads/adConfig.ts`. iOS release readiness depends on this
      launch placement only. Android remains intentionally unchanged.
- [x] Keep rewarded ads disabled for launch. Do not create or configure a
      rewarded unit until the product deliberately enables that placement.
- [ ] In AdMob **Privacy & messaging**, publish a European regulations message,
      choose the intended Google/ad-partner consent settings, publish applicable US
      state controls, and review whether an iOS IDFA explainer is appropriate.
      The app's native bridge already requests Apple's ATT prompt after UMP; do
      not enable a duplicate UMP IDFA prompt blindly. If used, its wording and
      ordering must match the implemented single ATT request.
- [ ] Add a public privacy-policy URL in AdMob and App Store Connect, and make
      its claims match the account/sync/purchase and advertising behavior below.
- [ ] Review Google's current iOS quick-start SKAdNetwork list and update
      `ios/RepBreak/Info.plist`; the checked-in list must not be assumed evergreen.
- [ ] Test UMP with registered test devices/forced EEA geography and reset UMP
      only in testing. Test ATT on a fresh install (or reset simulator privacy), for
      Allow, Ask App Not to Track, restricted, and global tracking disabled.
- [ ] Generate Xcode's privacy report from the final archive and review every
      embedded SDK/mediation adapter before answering App Store Connect.
- [ ] Re-run `npx tsc --noEmit`, `npm test -- --runInBand`, and a Release
      simulator/device build. Confirm the built Info.plist contains the real
      `GADApplicationIdentifier`, the existing ATT purpose string, and current
      SKAdNetwork entries. Never click live ads during testing.

Do not publish merely because the native build succeeds: the iOS IDs are now
configured in code, but UMP/privacy messages, disclosures, AdMob app approval,
and live fill remain external release requirements.

## Premium store identifiers

The confirmed Apple App Store Product ID is `repbreakliftime` (spelling is
intentional). Its App Store Connect reference name is
`com.sarken.repbreak.lifetime`; the reference name is metadata, not the Product
ID or an app bundle ID. Android retains its existing, separately configured SKU
`com.milleniumgroup.repbreak.premium.lifetime`. Do not derive or change native
bundle/package identifiers from either store product identifier.

## Privacy disclosure audit for App Store Connect

The app-owned backend currently sends and stores account identity (display name,
email, account/user ID), authentication data, synced workout plans/history and
reminder settings, leaderboard/profile activity, and verified premium purchase
entitlement/transaction evidence. Those are linked to an account when the user
signs in and are used for app functionality; passwords are authentication data
and must never be described as public profile content. Re-check server routes,
production logging/retention, support tooling, and the final privacy policy
before choosing exact App Store answers—this document is an engineering
inventory, not a fabricated legal answer.

Google's current Mobile Ads disclosure guide says its SDK may collect IP-derived
coarse location, crash logs, performance data, device identifiers (including the
advertising identifier when allowed), advertising data, and product interaction
data. In App Store Connect, review at least **Coarse Location, Device ID,
Advertising Data, Product Interaction, Crash Data, and Performance Data**, their
linkage, and purposes. For the personalized-ad configuration, **Device ID and
any other data actually combined across companies for targeted advertising or
measurement must be marked Used for Tracking**, with Third-Party Advertising
selected where applicable. Validate the generated privacy report and Google's
latest guide rather than copying these choices blindly; mediation or optional
reporting can add disclosures.

`ios/RepBreak/PrivacyInfo.xcprivacy` is the app's bundled privacy manifest for
app-owned collection/required-reason APIs. Embedded Google SDKs supply their own
manifests, which Xcode aggregates. A privacy manifest, App Store Connect Privacy
Nutrition Label, ATT purpose string/prompt, and AdMob's remote UMP messages are
four distinct obligations; none substitutes for another. The app manifest's
empty app-owned collected-data array and `NSPrivacyTracking=false` must be
re-audited against final first-party telemetry/domain behavior, while Google SDK
collection is reviewed from the generated aggregate report. Do not invent
tracking domains: declare only domains shown by the final SDK configuration and
network/privacy report.

Official references: [Google UMP setup](https://developers.google.com/admob/ios/privacy),
[Google iOS App Store disclosure](https://developers.google.com/admob/ios/privacy/data-disclosure),
[Google iOS quick start](https://developers.google.com/admob/ios/quick-start),
[AdMob message types](https://support.google.com/admob/answer/10114020), and
[Apple privacy manifests](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files).
