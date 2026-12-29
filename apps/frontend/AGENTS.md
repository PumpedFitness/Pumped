# Frontend — Agent Guidelines

## Stack

- React Native 0.85 + Expo + TypeScript (strict)
- Uniwind (Tailwind CSS v4 for React Native) — styling via `className`
- HeroUI Native (Button, Input, TextArea, BottomSheet, Slider, Portal)
- Drizzle ORM + expo-sqlite (local-first persistence)
- i18next + react-i18next (en + de, fully integrated — see i18n)
- Zustand for active state, MMKV for preferences, SQLite for workout recovery
- React Navigation (native-stack + bottom-tabs)
- Reanimated + Gesture Handler


## Data Layer

**SQLite owns training data.** MMKV stores device preferences, local identity,
home layout and overlay settings. Keep transient UI state in React. Zustand
owns the live workout. After migrations, `connectWorkoutRecovery` restores its
versioned checkpoint, supplies rest defaults and checkpoints draft edits in 200 ms windows. Starting,
pausing, resuming, completing sets, structural changes, discard and leaving the
foreground flush pending changes immediately.
Finish through `finishWorkout` so session, optional template update and draft
removal commit together. The checkpoint table has no reactive readers.

### Access rules (lint-enforced)

- **Never import `database`** outside `src/data/local/` — the
  `no-restricted-imports` rule blocks it. All reads/writes go through:
  - **`useRepository(table)`** — generic CRUD hook for any Drizzle table.
    No per-entity repository files.
  - **Shared hooks** in `src/hooks/<domain>/` subscribe to the relevant tables
    and call domain functions. Feature-only hooks live with their feature.
  - **Data-core functions** in `src/data/local/workouts/` (template/session
    hydration + transactional saves) serve hooks and application operations.

### Reactivity (tableVersions)

Every write notifies per-table subscribers (`src/data/local/tableVersions.ts`):

- `useRepository` writes re-render **every** component reading that table —
  no manual refresh / focus-effect hacks needed.
- `useTableQuery([tables], () => query(), deps)` — run a synchronous query,
  cached until one of the tables (or a dep) changes.
- Data-core write functions call `notifyTableChanged(...)` after their
  transaction. New write functions must do the same.

### Schema & Migrations

- Schema files: `src/data/local/schema/`; custom column helpers in
  `schema/columns.ts` (`enumText`, `jsonArray`)
- Migrations: `src/data/local/drizzle/` — `npx drizzle-kit generate`, then
  register in `drizzle/index.ts`
- Multi-table writes use `db.transaction` inside data-core functions
  (`useRepository` is single-table only)

## File Organization — screens grouped by feature

`src/screens/` is grouped by **domain feature**, not by navigator shape.
Related screens live together; each screen keeps its own folder with a
`components/` subfolder for its screen-local pieces. The navigation role of
each screen (tab / modal / detail) is declared in `navigation/`, not encoded
in the folder tree.

```
src/
├── navigation/            # AppNavigator (root stack), MainTabs, AppBar
│   └── navigation.d.ts    # global RootParamList — bare useNavigation() is typed
├── screens/
│   ├── library/ schedule/ history/ tracking/ trends/
│   └── health/ home/ onboarding/ settings/ share/
├── features/              # active-workout, dashboard, template-editor, workout-history
├── application/workouts/  # completion and recovery workflows
├── domain/                # analytics, sets, schedules, progression and workouts
├── components/            # SHARED app components only (used by 2+ screens)
│   ├── exercise/          # exercise UI shared across screens
│   ├── layout/            # AppShell, AppView, ModalHeader, ScreenHeader
│   ├── workout/           # current-workout overlay, template presentation
│   └── body/ brand/ feedback/ tour/
│   # design-system primitives (clay/, forms/, icons/ClayIcon, uniwind wrappers)
│   # + theme tokens/palette live in the @pumped/ui package (packages/ui/).
│   # Import via '@pumped/ui/clay/Button' (deep) or '@pumped/ui' (barrel).
├── hooks/                 # domain hooks
├── data/local/            # schema, migrations, useRepository, tableVersions,
│                          # workouts/ data core, resetAllData, database init
├── i18n/                  # i18next init + resources (en, de)
├── stores/                # zustand (auth, homescreen, current-workout draft)
├── types/  utils/         # (theme tokens/palette moved to @pumped/ui)
```

Shared modules must not import screens. Move reusable calculations to
`domain/`, multi-screen workflows to `features/`, and shared React subscriptions to
`hooks/`. Put multi-step operations that coordinate stores and persistence in
`application/`. Keep data access out of stores and domain
rules. Use `WORKOUT_TEMPLATE_TABLES` for hydrated template dependencies. Prefer
date- or exercise-scoped reads for schedules and progression. Run
`bun apps/frontend/scripts/check-workout-storage.ts` from the root to test
migrations, recovery, rollback and query counts with an isolated SQLite database.
Append `--benchmark` to measure template, history, calendar page and progression
reads at 1,000 and 10,000 synthetic sessions. These are Bun timings, not device
render times. Use a disposable device for the Maestro suite because some flows
clear app data.

**Co-location rule:** a component used by exactly one screen lives in that
screen's `components/` subfolder (a screen-local hook sits next to the screen
file). Promote to `src/components/` only when a second screen needs it. When
adding a screen, drop it in the feature folder it belongs to (new feature →
new top-level folder) and register the route in `navigation/`.

**Imports:** use the `@/` path alias (`@/* → src/*`, configured in
`tsconfig.json`, resolved by both TS and Metro) for anything outside the
current folder — e.g. `import { ClayIcon } from '@/components/icons/ClayIcon'`.
Keep same-folder imports relative (`./Foo`, `./components/Foo`) so a folder
stays internally relative and survives being moved as a unit. No `../` imports
— they break on every folder move; that's the whole point of the alias.

## REUSE BEFORE YOU BUILD

Check this catalog (then heroui-native's exports) before writing any new UI.
Do not hand-roll a button/row/sheet/search/empty-state that already exists.

The `clay/…`, `forms/…`, and `icons/…` entries below now live in the
**`@pumped/ui`** package — import them via a deep path
(`import { Button } from '@pumped/ui/clay/Button'`) or the barrel
(`import { Button } from '@pumped/ui'`). `layout/…` and `exercise/…` stay in the
app (`@/components/…`). Add new design-system primitives to `packages/ui/`, not
the app.

| Need | Use |
|---|---|
| Screen wrapper, tab screen | `layout/AppShell` (reserves floating-tab-bar space) |
| Screen wrapper, stack screen | `layout/AppView` (SafeAreaView + edges prop) |
| Back-button header | `layout/ScreenHeader` |
| Modal Cancel/Title/Action header | `layout/ModalHeader` |
| Button (className-styled code) | heroui `Button` + `Button.Label` (variants: primary/secondary/ghost/danger-soft, `feedbackVariant="scale"`) |
| Button (token-styled legacy) | `clay/Button`, `clay/CTAButton` |
| Text input / textarea | heroui `Input` / `TextArea` |
| Search input (with icon) | `forms/SearchInput` (heights 48/52/54, `sheetAware`) |
| Bottom sheet | heroui `BottomSheet` (+ `useBottomSheetAwareHandlers`) |
| Option picker sheet (enums) | `forms/OptionSelectorSheet` |
| Optional numeric slider sheet | `forms/OptionalSliderSheet` |
| Selectable option row | `forms/SelectableRow` |
| Pick-or-create from a list | `forms/LibraryPicker` |
| Wheel picker (Android dates) | `forms/WheelPicker`, `forms/DateWheelPicker` |
| Date picker (iOS) | `DateTimePicker` from `@expo/ui/community/datetime-picker` |
| Card surface | `clay/Card` (variants card/sunk/raised/float) |
| Settings row | `clay/ListRow` (+ `clay/SettingsSection`, `clay/EditableRow`) |
| Segmented control | `clay/SegmentedControl` |
| Swipe-to-delete | `clay/SwipeToDelete` |
| Ring gauge / step dots | `clay/RingGauge`, `clay/StepDots` |
| Confirm/option popup | `clay/option-popup` (`OptionPopup`) |
| Empty state (dashed box) | `clay/EmptyState` |
| Exercise row (list/selection) | `exercise/ExerciseRowCard` (+ `exercise/exerciseFilter`) |
| Exercise card with sets | `exercise/ExerciseCard` + `exercise/set-table` |
| Icons | `icons/ClayIcon` — add new icons to its `PATHS` record |

## Navigation

- **Root stack** (`AppNavigator`): Onboarding, Main, + modals
  (`slide_from_bottom` + `presentation:'modal'`) and details (`slide_from_right`)
- **Tabs** (`MainTabs`): Home, Plan, Library, History, Profile — custom `AppBar`
- `navigation.d.ts` registers `RootStackParamList` globally: bare
  `useNavigation()` and `navigate()` are typed. Tab screens that navigate the
  parent stack use `CompositeScreenProps` (see `HistoryScreen`).
- **Result passing** (`ExerciseSelection`): push with
  `{ selectedExerciseIds, returnRouteKey: route.key }`; the selection screen
  dispatches `CommonActions.setParams({ exerciseSelection })` against
  `returnRouteKey` and pops. Callers consume the param in an effect guarded by
  an applied-id ref. Preserve this pattern when adding selection-style flows.
- Adding a screen: create `src/screens/<kebab-route>/`, register in
  `AppNavigator`/`MainTabs`, extend the param list.

## Styling

- **Tailwind `className` via Uniwind everywhere.** `style={}` is allowed ONLY
  for: Reanimated animated styles, safe-area inset values, SVG props,
  data-driven/computed values, and the RN shadow token objects
  (`shadows.*` from `theme/tokens.ts`).
- Third-party components without className: use the wrappers from `@pumped/ui`
  (`AnimatedView`) or add one to `packages/ui/uniwind.ts`.
- Exact values over near-miss scale classes: `text-[15px]`, `rounded-[18px]`,
  `gap-[13px]`. Don't use `t-*` typography utilities as approximations (they
  set weight/tracking/line-height). Don't use `/NN` opacity modifiers on theme
  colors when replacing an `rgba(...)` (oklab color-mix drifts) — use
  `bg-[rgba(...)]`.
- Pressed states: `active:` variants.
- `theme/tokens.ts` is for JS contexts only (icon `color` props, shadows,
  animation math). Design tokens/utilities live in `global.css`
  (`t-display` 30 · `t-title` 21 · `t-heading` 17 · `t-body` 15 · `t-label`
  13.5 · `t-caption` 12.5 · `t-eyebrow` 11 uppercase).
- Light theme, Clay design system (terracotta accent, moss brand, cream surfaces).

## i18n — every user-facing string goes through t()

- `useTranslation()` in components; data-layer throw sites use `i18n.t()`;
  pure formatters take a `t` parameter.
- Keys live in `src/i18n/resources.ts` — **always add both `en` and `de`**
  (informal du-form German). Typed `t()`: a wrong key is a typecheck error.
- Plurals: `_one`/`_other` keys + `t(key, { count })`. Interpolation:
  `{{name}}`.
- Module-level label constants carry `labelKey` (resolved with `t()` at
  render) — never call `t()` at module scope.
- Dates/weekdays/months: `toLocaleDateString(i18n.language, …)` — no
  hardcoded month/day-name arrays.
- Language switcher lives in Profile → Preferences; persisted via MMKV.

## Mobile Input Rules

- Text/number input: **inline editing with the OS keyboard** — no custom
  bottom sheets for text entry.
- Bottom sheets are for pickers only (dates, option selection).
- Dates: `@expo/ui` DateTimePicker on iOS + custom `WheelPicker` on Android.
  Do NOT add `@react-native-community/datetimepicker` (broken).
- Confirmations/errors: OS-native `Alert.alert` (heroui Toast is unused by
  convention).

## Code Quality (lint-enforced)

- Named exports only; dedicated `type XxxProps = {…}` for props (no
  interfaces, no inline types).
- Screens stay thin: compose sub-components; sheets/editing state live in the
  sub-component that owns them.
- Limits: complexity 15, 150 lines/function, 400 lines/file. Do not add
  per-file overrides — split the component instead.
- Zero `eslint-disable` comments in src/ — keep it that way.

## Auto testIDs for Maestro (`babel-plugins/auto-test-id.js`)

A compile-time Babel plugin auto-injects a `testID` onto a small allowlist of
interactive clay primitives — currently `Button`, `CTAButton`, `ListRow`,
`EditableRow`, `SegmentedControl` (configured in `babel.config.js`, runs before
the reanimated plugin). The id is derived from the element's **static visible
text**, snake_cased:

- `<Button>Save Profile</Button>` → `testID="save_profile"`
- nested text works too: `<Button><Text>Save Profile</Text></Button>` → same
- string `label` props count: `<CTAButton label="Save Profile" />` → same

It's idempotent and conservative:

- An explicit `testID` on the element is **never** overwritten — that's how you
  opt out or override: `<Button testID="my_id">…</Button>`.
- If the text is dynamic (`<Button>{label}</Button>`, a `t(...)` call, etc.) no
  id is derived — add an explicit `testID` for those.

The allowlisted primitives forward `testID` to their root native element, so the
derived id reaches the rendered tree. Proof/spec lives in
`babel-plugins/__tests__/auto-test-id.test.js`.

## Commands (from `apps/frontend/`)

- `bun run typecheck` · `bun run lint` · `bun run format`
- `bun run ios` / `bun run android` / `bun run start`
- `bun run db:generate` — drizzle migrations
- `bun run e2e` / `e2e:android` — Maestro flows via `maestro-runner` (single
  Go binary, no JVM); `.maestro/`, needs a booted device with the app installed
  — see `.maestro/README.md`. CI: `.github/workflows/ci.yml`.

## Verification before committing

- After major frontend changes and before committing, run `bun run typecheck`,
  `bun run lint`, `bun run test`, and the complete Maestro suite with
  `bun run e2e` or `bun run e2e:android` on an installed app.
- Changes to navigation, persistence, native UI, platform-specific behavior,
  or Maestro flows must be verified on both iOS and Android.
- Do not treat typecheck, lint, and unit tests alone as complete verification.
  If a required local simulator/emulator is unavailable, say that E2E is
  unverified and do not commit unless the user explicitly accepts that gap.
