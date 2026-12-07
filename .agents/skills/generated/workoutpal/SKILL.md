---
name: workoutpal
description: "Skill for the Workoutpal area of workoutpall. 4 symbols across 2 files."
---

# Workoutpal

4 symbols | 2 files | Cohesion: 100%

## When to Use

- Working with code in `android/`
- Understanding how getReactNativeHost, onCreate, getMainComponentName work
- Modifying workoutpal-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `android/app/src/main/java/com/workoutpal/MainApplication.java` | getReactNativeHost, onCreate |
| `android/app/src/main/java/com/workoutpal/MainActivity.java` | getMainComponentName, createReactActivityDelegate |

## Entry Points

Start here when exploring this area:

- **`getReactNativeHost`** (Method) — `android/app/src/main/java/com/workoutpal/MainApplication.java:46`
- **`onCreate`** (Method) — `android/app/src/main/java/com/workoutpal/MainApplication.java:51`
- **`getMainComponentName`** (Method) — `android/app/src/main/java/com/workoutpal/MainActivity.java:13`
- **`createReactActivityDelegate`** (Method) — `android/app/src/main/java/com/workoutpal/MainActivity.java:23`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `getReactNativeHost` | Method | `android/app/src/main/java/com/workoutpal/MainApplication.java` | 46 |
| `onCreate` | Method | `android/app/src/main/java/com/workoutpal/MainApplication.java` | 51 |
| `getMainComponentName` | Method | `android/app/src/main/java/com/workoutpal/MainActivity.java` | 13 |
| `createReactActivityDelegate` | Method | `android/app/src/main/java/com/workoutpal/MainActivity.java` | 23 |

## How to Explore

1. `gitnexus_context({name: "getReactNativeHost"})` — see callers and callees
2. `gitnexus_query({query: "workoutpal"})` — find related execution flows
3. Read key files listed above for implementation details
