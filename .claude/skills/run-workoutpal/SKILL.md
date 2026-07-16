---
name: run-workoutpal
description: "Use when the user wants to run, launch, build, install, or screenshot the WorkoutPal React Native app — on the iOS Simulator or a physical iPhone, with or without the Metro/Node dev server. Examples: \"run the app\", \"launch WorkoutPal on my phone\", \"build it for the device\", \"run it on the simulator\", \"install it on my iPhone without Metro\"."
---

# Running WorkoutPal (iOS)

React Native **0.71.19** app. Bare workflow, not a git repo. Android is scaffolded but iOS is the tested target.

## Project facts (hardcode these)

| Thing | Value |
|-------|-------|
| Scheme / app name | `WorkoutPal` |
| Workspace | `ios/WorkoutPal.xcworkspace` (always `-workspace`, never `-project`) |
| Bundle ID | `com.milleniumgroup.workoutpal` |
| Signing team | `3GG89T2G72` (already set in `project.pbxproj`, `CODE_SIGN_STYLE=Automatic`) |
| Toolchain | Xcode 26.5, CocoaPods installed (run with `LANG=en_US.UTF-8`) |

Metro/JS bundler: needed for **Debug** builds (JS served live), **not** for **Release** builds (JS is bundled into the app).

## First: pick the two axes

1. **Where** — Simulator (fast, no signing) or **physical device** (needs signing; only way to test real notifications, since Notifee only fires on device).
2. **Debug or Release** — Debug loads JS from Metro (live reload, needs the server running). Release embeds `main.jsbundle` and runs standalone (**this is what "without the Node server" means**).

Default to **Simulator + Debug** for a quick look; use **device + Release** when the user says "on my phone" or "without Metro".

---

## A. Simulator (Debug)

```bash
# Start Metro in the background (leave running)
cd /Users/vlad/Documents/AppDev/workoutpall && npx react-native start

# Build + install + launch on a booted simulator
npx react-native run-ios --simulator "iPhone 15"
```

If `run-ios` is flaky, build with `xcodebuild ... -sdk iphonesimulator -destination 'platform=iOS Simulator,name=iPhone 15'` then `xcrun simctl install booted <app>` + `xcrun simctl launch booted com.milleniumgroup.workoutpal`.

**Screenshot the simulator:** `xcrun simctl io booted screenshot <path>.png` then Read the PNG.

Wait for Metro's bundle before screenshotting:
```bash
until curl -s "http://localhost:8081/index.bundle?platform=ios&dev=true&minify=false" -o /dev/null -w "%{http_code}" | grep -q 200; do sleep 2; done
```

---

## B. Physical iPhone, standalone / no Metro (Release) — the reliable path

### 1. Find the device UDID (do NOT hardcode; it changes per device)
```bash
xcrun devicectl list devices     # shows name, UDID, "available (paired)" / state
xcrun xctrace list devices | grep -v Simulator
```
Confirm dev mode + connection:
```bash
xcrun devicectl device info details --device <UDID> | grep -iE "developerModeStatus|transportType|tunnelState"
```
Need `developerModeStatus: enabled` and `tunnelState: connected`. If dev mode is off, the user must enable it in Settings › Privacy & Security › Developer Mode (device-side, can't be automated).

### 2. Build Release (bundles JS, signs for device)
```bash
cd /Users/vlad/Documents/AppDev/workoutpall/ios
xcodebuild \
  -workspace WorkoutPal.xcworkspace \
  -scheme WorkoutPal \
  -configuration Release \
  -destination "id=<UDID>" \
  -derivedDataPath build \
  -allowProvisioningUpdates
```
First-time Release builds are slow (Flipper/Folly/Hermes). Run in the background and watch the log for `error:` / `BUILD SUCCEEDED` / `BUILD FAILED`. `-allowProvisioningUpdates` lets Xcode mint the profile.

### 3. Install + launch (no Metro)
```bash
APP=ios/build/Build/Products/Release-iphoneos/WorkoutPal.app
xcrun devicectl device install app --device <UDID> "$APP"
xcrun devicectl device process launch --device <UDID> com.milleniumgroup.workoutpal
```

### 4. Confirm it's actually running (not crash-on-launch)
```bash
xcrun devicectl device info processes --device <UDID> | grep -i workoutpal
```
A PID = alive. Verify `main.jsbundle` exists in the `.app` beforehand — its absence means a Release build that will white-screen without Metro.

**Device + Debug (live reload on phone):** same as Release but `-configuration Debug`, keep Metro running, and the phone must reach the Mac's Metro (USB or same Wi-Fi).

---

## Known gotchas (already fixed in-repo — re-apply only after a clean checkout or `pod install` that reverts them)

1. **Yoga won't compile on Xcode 15+ / 26.x.** RN 0.71's Yoga uses `operator"" _pt` (space before suffix); newer Clang's `-Wdeprecated-literal-operator` + `-Werror` makes it fatal. Fixed by a `post_install` loop in `ios/Podfile` setting `GCC_TREAT_WARNINGS_AS_ERRORS=NO`, `GCC_WARN_INHIBIT_ALL_WARNINGS=YES`, and `-Wno-deprecated-literal-operator` on every pod. After editing the Podfile, run `cd ios && LANG=en_US.UTF-8 pod install`.
2. **Bundle ID must not be the RN placeholder.** `org.reactjs.native.example.*` cannot be provisioned by Apple → "No profiles were found". It's set to `com.milleniumgroup.workoutpal`.
3. **"PLA Update available" signing error** = the Apple Developer account holder must accept the updated Program License Agreement at developer.apple.com. Cannot be automated — the user must do it, then rebuild.
4. **Notifee** is a native module: after `npm install` on a fresh checkout, run `cd ios && pod install` and rebuild — a JS-only reload won't link it. Pinned at 7.8.2 (9.x needs compileSdk 34+ / newer iOS deployment target).

## Verify a change actually works

After code edits, prefer driving the real flow: rebuild, install, launch, then screenshot (simulator) or check the process/logs (device). Release builds do **not** pick up live JS edits — rebuild to see changes, or use Debug + Metro for active iteration.
