---
name: database
description: "Skill for the Database area of workoutpall. 25 symbols across 2 files."
---

# Database

25 symbols | 2 files | Cohesion: 66%

## When to Use

- Working with code in `src/`
- Understanding how getExercises, getWorkouts, getDatabaseSummary work
- Modifying database-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `src/database/workoutDatabase.ts` | decodeJsonArray, rowToExercise, getExercises, getWorkouts, getDatabaseSummary (+13) |
| `App.tsx` | App, refreshWorkoutData, setupDatabase, handleSaveExercise, splitFormList (+2) |

## Entry Points

Start here when exploring this area:

- **`getExercises`** (Function) — `src/database/workoutDatabase.ts:358`
- **`getWorkouts`** (Function) — `src/database/workoutDatabase.ts:372`
- **`getDatabaseSummary`** (Function) — `src/database/workoutDatabase.ts:451`
- **`createExercise`** (Function) — `src/database/workoutDatabase.ts:110`
- **`seedBodyweightExerciseLibrary`** (Function) — `src/database/workoutDatabase.ts:155`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `getExercises` | Function | `src/database/workoutDatabase.ts` | 358 |
| `getWorkouts` | Function | `src/database/workoutDatabase.ts` | 372 |
| `getDatabaseSummary` | Function | `src/database/workoutDatabase.ts` | 451 |
| `createExercise` | Function | `src/database/workoutDatabase.ts` | 110 |
| `seedBodyweightExerciseLibrary` | Function | `src/database/workoutDatabase.ts` | 155 |
| `createWorkout` | Function | `src/database/workoutDatabase.ts` | 188 |
| `getDatabase` | Function | `src/database/workoutDatabase.ts` | 38 |
| `initializeDatabase` | Function | `src/database/workoutDatabase.ts` | 49 |
| `getWorkoutCount` | Function | `src/database/workoutDatabase.ts` | 255 |
| `seedInitialWorkoutData` | Function | `src/database/workoutDatabase.ts` | 263 |
| `App` | Function | `App.tsx` | 925 |
| `refreshWorkoutData` | Function | `App.tsx` | 947 |
| `setupDatabase` | Function | `App.tsx` | 961 |
| `decodeJsonArray` | Function | `src/database/workoutDatabase.ts` | 25 |
| `rowToExercise` | Function | `src/database/workoutDatabase.ts` | 345 |
| `handleSaveExercise` | Function | `App.tsx` | 1151 |
| `nowIso` | Function | `src/database/workoutDatabase.ts` | 21 |
| `encodeJson` | Function | `src/database/workoutDatabase.ts` | 23 |
| `insertOrReplaceExercise` | Function | `src/database/workoutDatabase.ts` | 124 |
| `mergeDuplicateSeedExercises` | Function | `src/database/workoutDatabase.ts` | 169 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `HandleSaveWorkout → DecodeJsonArray` | cross_community | 6 |
| `HandleSaveExercise → DecodeJsonArray` | cross_community | 6 |
| `HandleSaveWorkout → GetDatabase` | cross_community | 5 |
| `HandleSaveExercise → GetDatabase` | cross_community | 5 |
| `SetupDatabase → GetDatabase` | cross_community | 5 |
| `SeedInitialWorkoutData → EncodeJson` | cross_community | 4 |
| `SeedInitialWorkoutData → GetDatabase` | cross_community | 4 |
| `HandleSaveExercise → EncodeJson` | intra_community | 4 |
| `SetupDatabase → NowIso` | cross_community | 4 |
| `SetupDatabase → CreateId` | cross_community | 4 |

## How to Explore

1. `gitnexus_context({name: "getExercises"})` — see callers and callees
2. `gitnexus_query({query: "database"})` — find related execution flows
3. Read key files listed above for implementation details
