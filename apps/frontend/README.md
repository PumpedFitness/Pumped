# Pumped Frontend

React Native (Expo) fitness tracking app with an offline-first SQLite data layer.

## Getting started

Install dependencies and run the app from the repository root.

```sh
bun run install:all
bun run frontend:android  # or bun run frontend:ios
```

## Where code belongs

| Directory under `src/` | Responsibility |
| --- | --- |
| `navigation/` | Register routes and assemble the stack and tabs |
| `screens/` | Compose a route and handle its navigation parameters |
| `features/` | Own an interactive workflow, including its local UI and hooks |
| `components/` | Share presentation across features. App-independent primitives live in `packages/ui` |
| `hooks/` | Subscribe to data and state across features, grouped by domain |
| `application/` | Coordinate workflows across storage and state without React |
| `domain/` | Calculate training rules, analytics, progression and schedule results from inputs |
| `types/` | Share value types, enums and input contracts across layers |
| `stores/` | Manage live state with Zustand and preferences with MMKV |
| `data/local/` | Own SQLite, Drizzle schemas, migrations, queries and transactions |
| `lib/` | Provide health algorithms, device adapters and sharing utilities |

Only navigation should import screens from outside the screen tree. Keep shared hooks independent
of screens and features. Put hooks used by one feature next to that feature. Dependency Cruiser
checks runtime boundaries in the root `.dependency-cruiser.cjs`.
Screens compose features. The source check also rejects imports between different
features, including type imports and re-exports.

## Workout lifecycle

1. `hooks/workouts/useWorkoutLauncher.ts` loads a template or starts a private session.
   `stores/currentWorkoutStore.ts` owns the editable draft.
2. `features/active-workout/` renders sets and calls store actions. Rules for validation,
   completion and template synchronization live in `domain/workouts/currentWorkoutModel.ts`.
3. After migrations, `application/workouts/workoutRecovery.ts` restores the SQLite checkpoint.
   Rapid field edits share a 200 ms save window. Set completion, pause, discard and leaving the
   foreground flush changes immediately. A process kill can lose pending field edits.
4. `application/workouts/finishWorkout.ts` prepares the completed snapshot. The database
   transaction writes the session and sets, optionally updates the template and clears the checkpoint.
5. The calendar reads the selected period through `hooks/workouts/useWorkoutHistory.ts`.
   Earlier sessions count toward personal records. The record index is shared across calendar pages.
   Trends loads 20 workouts initially and expands in groups of 20. The dashboard reads
   seven weeks with a day of DST padding plus the latest three sessions for the planned
   template. Dashboard queries skip the record index and heart rate samples.
   Exercise analytics reads only the selected exercise through `data/local/workouts/exerciseHistory.ts`.

## Data access

Use `useRepository(table)` for single-table CRUD. For a multi-table read, add a query to the
appropriate `data/local/` subdirectory and subscribe with `useTableQuery(tables, query, deps)`.
Use `data/local/workouts/queryTables.ts` for shared session dependencies.
List the tables and parameter values the query depends on. Multi-table writes belong in one
transaction. Call `notifyTableChanged` after the transaction commits for tables with reactive readers.

Define shared input types in `types/` and table definitions in `data/local/schema/`.
Register migrations in `data/local/drizzle/meta/_journal.json` and regenerate the migration index
with `bun apps/frontend/scripts/generate-migrations.ts` from the root. Snapshot 0033 captures the current managed schema after the hand-written migrations.
The original legacy sync tables are outside the managed schema. Keep historical SQL unchanged.
Run `bun run check:schema` to compare the latest journal snapshot with the schema and verify migrated columns and indexes.
`initDatabase()` applies pending migrations at startup and seeds the built-in catalog.
Development builds also load sample data through `data/local/seed.ts`.

## Scripts

Run these commands from `apps/frontend/`.

| Script                | Description                            |
| --------------------- | -------------------------------------- |
| `bun run ios`         | Build and run on iOS                   |
| `bun run android`     | Build and run on Android               |
| `bun run start`       | Start Metro dev server                 |
| `bun run db:generate` | Generate migration from schema changes |
| `bun run lint`        | Run ESLint                             |
| `bun run typecheck`   | Run TypeScript without emitting files  |
| `bun run format`      | Run Prettier                           |
| `bun run test`        | Run tests                              |

## Tech Stack

- **Framework**: React Native 0.85 + Expo 56
- **Database**: SQLite (expo-sqlite) + Drizzle ORM
- **State**: Zustand + MMKV
- **UI**: HeroUI Native + Tailwind (Uniwind)
- **Navigation**: React Navigation 7
