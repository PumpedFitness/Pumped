import { Database } from 'bun:sqlite';
import { mock } from 'bun:test';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import assert from 'node:assert/strict';
import journal from '../src/data/local/drizzle/meta/_journal.json';

const sqlite = new Database(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON');
for (const { tag } of journal.entries) {
  sqlite.exec(
    await Bun.file(
      new URL('../src/data/local/drizzle/' + tag + '.sql', import.meta.url),
    ).text(),
  );
}
let queries = 0;
const db = drizzle(sqlite, {
  logger: {
    logQuery() {
      queries++;
    },
  },
});
mock.module('@/data/local/database', () => ({ db }));
mock.module('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
mock.module('@/i18n', () => ({ i18n: { t: (key: string) => key } }));
const sessions = await import('@/data/local/workouts/sessions');
const templates = await import('@/data/local/workouts/templates');
const { connectWorkoutRecovery } = await import(
  '@/application/workouts/workoutRecovery'
);
const { useCurrentWorkoutStore: store } = await import(
  '@/stores/currentWorkoutStore'
);
const { readDraft } = await import('@/data/local/workouts/draft');
const report = (issue: string) => assert.fail(issue);
sqlite.exec(
  "INSERT OR REPLACE INTO set_type (id,name,default_rest_seconds,created_at) VALUES ('NORMAL','Working',90,0)",
);
const initial = connectWorkoutRecovery(report);
store.getState().startEmptyWorkout('Press');
store.getState().updateExercises(['bench']);
const first = store.getState().currentWorkout!.exercises[0];
assert.equal(first.sets[0].restSeconds, 90);
store.getState().updateSet(first.id, first.sets[0].id, {
  fieldValues: [{ fieldId: 'reps', number: 8 }],
  hiddenValues: new Map([['weight', { fieldId: 'weight', number: 42 }]]),
});
queries = 0;
for (let i = 1; i <= 20; i++)
  store.getState().updateSet(first.id, first.sets[0].id, { restSeconds: i });
assert.equal(queries, 0);
initial.flush();
assert.equal(queries, 1);
assert.equal(
  JSON.parse(readDraft()!).workout.exercises[0].sets[0].restSeconds,
  20,
);
store.getState().pauseWorkout();
const draft = store.getState().currentWorkout!;
initial.disconnect();
store.setState({ currentWorkout: null });
const recovery = connectWorkoutRecovery(report);
assert.deepEqual(store.getState().currentWorkout, draft);
store.getState().updateSet(first.id, first.sets[0].id, { restSeconds: 30 });
store.getState().discardWorkout();
await Bun.sleep(250);
assert.equal(readDraft(), undefined);
store.getState().startEmptyWorkout('Retry');
const saved = readDraft();
assert.ok(saved);
const template = templates.saveWorkoutTemplate({
  name: 'Original',
  exercises: [],
});
const update = { id: template.id, name: 'Edited', exercises: [] };
const set = {
  exerciseId: 'bench',
  exercisePosition: 0,
  setPosition: 0,
  setType: 'NORMAL' as const,
};
const input = {
  id: 'one',
  name: 'Bench',
  startedAt: 100,
  endedAt: 200,
  workoutTemplateId: template.id,
  sets: [set],
};
sqlite.exec(
  "CREATE TRIGGER stop_save BEFORE DELETE ON workout_draft BEGIN SELECT RAISE(ABORT,'rollback'); END",
);
assert.throws(() => sessions.saveCompletedWorkout(input, update));
assert.equal(templates.getWorkoutTemplate(template.id)?.name, 'Original');
assert.equal(sessions.getWorkoutSession(input.id), null);
assert.equal(readDraft(), saved);
sqlite.exec('DROP TRIGGER stop_save');
sessions.saveCompletedWorkout(input, update);
assert.equal(readDraft(), undefined);
assert.equal(templates.getWorkoutTemplate(template.id)?.name, 'Edited');
sessions.saveCompletedWorkout({
  ...input,
  id: 'two',
  startedAt: 300,
  endedAt: 400,
  sets: [{ ...set, setPosition: 1 }, set],
});
assert.deepEqual(
  sessions.listCompletedWorkouts().map(s => s.sets.map(row => row.setPosition)),
  [[0, 1], [0]],
);
assert.deepEqual(
  sessions
    .latestExerciseSets(['bench'])
    .get('bench')
    ?.map(s => s.workoutSessionId),
  ['two', 'two'],
);
assert.deepEqual(
  sessions.weekCompletions(100, 300).map(s => s.id),
  ['one'],
);
const paired = templates.saveWorkoutTemplate({
  name: 'Paired',
  supersets: [{ id: 'pair', restSeconds: 75, transitionRestSeconds: 5 }],
  exercises: ['pull', 'push'].map(exerciseId => ({
    exerciseId,
    supersetId: 'pair',
    sets: [set, set],
  })),
});
assert.deepEqual(
  templates.listWorkoutTemplates().find(item => item.id === paired.id),
  paired,
);
assert.deepEqual(
  paired.exercises.map(exercise => exercise.sets.map(row => row.position)),
  [
    [0, 1],
    [0, 1],
  ],
);
assert.ok(paired.supersets[0]?.id);
assert.ok(
  paired.exercises.every(
    exercise => exercise.supersetId === paired.supersets[0].id,
  ),
);
const other = { ...set, exerciseId: 'squat' };
sessions.saveCompletedWorkout({
  ...input,
  id: 'third',
  startedAt: 500,
  endedAt: 600,
  sets: [other],
});
queries = 0;
const latest = sessions.latestExerciseSets(['bench', 'squat', 'missing']);
assert.equal(queries, 1);
assert.equal(latest.get('bench')?.length, 2);
assert.equal(latest.get('squat')?.[0].workoutSessionId, 'third');
assert.equal(latest.has('missing'), false);
queries = 0;
assert.deepEqual(
  sessions
    .listCompletedWorkouts({ limit: 2 })
    .map(row => [row.id, row.sets.length]),
  [
    ['third', 1],
    ['two', 2],
  ],
);
assert.equal(queries, 2);
assert.deepEqual(
  sessions.listCompletedWorkouts({ since: 450 }).map(row => row.id),
  ['third'],
);
assert.deepEqual(
  sessions
    .listCompletedWorkouts({ since: 450, templateId: template.id })
    .map(row => row.id),
  ['third', 'two', 'one'],
);
assert.deepEqual(sqlite.query('PRAGMA foreign_key_check').all(), []);
recovery.disconnect();
if (process.argv.includes('--benchmark')) {
  function measure(label: string, read: () => number) {
    const times = [];
    let rows = 0;
    for (let i = 0; i < 3; i++) {
      queries = 0;
      const start = performance.now();
      rows = read();
      times.push(performance.now() - start);
    }
    console.log(
      label,
      rows,
      'rows',
      queries,
      'queries',
      times.sort((a, b) => a - b)[1].toFixed(1),
      'ms median',
    );
  }
  for (let i = 0; i < 100; i++)
    templates.saveWorkoutTemplate({
      name: 'Plan ' + i,
      exercises: Array.from({ length: 6 }, (_, j) => ({
        exerciseId: 'lift' + j,
        sets: [set, set, set],
      })),
    });
  measure('Templates', () => templates.listWorkoutTemplates().length);
  const add = sqlite.prepare(
    "INSERT INTO workout_session(id,user_id,name,started_at,ended_at) VALUES (?, 'local','Benchmark',?,?)",
  );
  const log = sqlite.prepare(
    `INSERT INTO performed_set(id,workout_session_id,exercise_id,exercise_position,set_position,set_type,field_values) VALUES (?,?,?,?,?,'NORMAL','[{"fieldId":"weight","number":50},{"fieldId":"reps","number":8}]')`,
  );
  let count = 0;
  for (const n of [1000, 10000]) {
    sqlite.transaction(() => {
      for (; count < n; count++) {
        const id = 'w' + count;
        add.run(id, 1000 + count, 1001 + count);
        for (let j = 0; j < 12; j++)
          log.run(
            id + '-' + j,
            id,
            'lift' + Math.floor(j / 3),
            Math.floor(j / 3),
            j % 3,
          );
      }
    })();
    measure(
      'Latest 20 sessions',
      () => sessions.listCompletedWorkouts({ limit: 20 }).length,
    );
    measure(
      'Recent 50 plus template',
      () =>
        sessions.listCompletedWorkouts({
          since: n + 950,
          templateId: template.id,
        }).length,
    );
    measure('History', () => sessions.listCompletedWorkouts().length);
    measure(
      '30-workout page',
      () =>
        sessions.listCompletedWorkouts({ from: n + 970, until: n + 1000 })
          .length,
    );
    measure(
      'Progression',
      () => sessions.latestExerciseSets(['lift1']).get('lift1')?.length ?? 0,
    );
  }
}
assert.equal(
  sessions.listCompletedWorkouts({ from: 100, until: 300 })[0].id,
  'one',
);
assert.equal(sessions.historySummary().earliest, 100);
const ordered = [...sessions.recordInputs()];
assert.equal(ordered.length, sessions.historySummary().total);
assert.deepEqual(
  ordered.slice(0, 3).map(row => [row.id, row.sets.length]),
  [
    ['one', 1],
    ['two', 2],
    ['third', 1],
  ],
);
assert.ok(
  ordered.every((row, i) => !i || row.startedAt >= ordered[i - 1].startedAt),
);
queries = 0;
templates.listWorkoutTemplates();
assert.equal(queries, 4);
queries = 0;
assert.equal(
  sessions.listCompletedWorkouts({ from: 100, until: 400 }).length,
  2,
);
assert.equal(queries, 2);
// The fourth matching workout must displace the oldest, even when all are
// outside the dashboard window.
sessions.saveCompletedWorkout({
  ...input,
  id: 'fourth',
  startedAt: 700,
  endedAt: 800,
});
assert.deepEqual(
  sessions
    .listCompletedWorkouts({ since: 20000, templateId: template.id })
    .map(s => s.id),
  ['fourth', 'third', 'two'],
);
const { getTableVersion } = await import('@/data/local/tableVersions');
const { historyTables } = await import('@/data/local/workouts/queryTables');
const beforeDelete = getTableVersion(...historyTables);
templates.deleteWorkoutTemplate(template.id);
assert.ok(getTableVersion(...historyTables) > beforeDelete);
assert.equal(sessions.getWorkoutSession('one')?.workoutTemplateId, null);
sqlite.close();
console.log('Workout storage checks passed');
