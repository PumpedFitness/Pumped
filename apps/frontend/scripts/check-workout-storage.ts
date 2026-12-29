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
const db = drizzle(sqlite);
mock.module('@/data/local/database', () => ({ db }));
mock.module('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
mock.module('@/i18n', () => ({ i18n: { t: (key: string) => key } }));
const sessions = await import('@/data/local/workouts/sessions');
const templates = await import('@/data/local/workouts/templates');
const { connectWorkoutRecovery } = await import('@/hooks/workoutRecovery');
const { useCurrentWorkoutStore: store } = await import(
  '@/stores/currentWorkoutStore'
);
const { readDraft } = await import('@/data/local/workouts/draft');
const report = (issue: string) => assert.fail(issue);
sqlite.exec(
  "INSERT OR REPLACE INTO set_type (id,name,default_rest_seconds,created_at) VALUES ('NORMAL','Working',90,0)",
);
const stop = connectWorkoutRecovery(report);
store.getState().startEmptyWorkout('Press');
store.getState().updateExercises(['bench']);
const first = store.getState().currentWorkout!.exercises[0];
assert.equal(first.sets[0].restSeconds, 90);
store.getState().updateSet(first.id, first.sets[0].id, {
  fieldValues: [{ fieldId: 'reps', number: 8 }],
  hiddenValues: new Map([['weight', { fieldId: 'weight', number: 42 }]]),
});
store.getState().pauseWorkout();
const draft = store.getState().currentWorkout!;
stop();
store.setState({ currentWorkout: null });
const disconnect = connectWorkoutRecovery(report);
assert.deepEqual(store.getState().currentWorkout, draft);
store.getState().discardWorkout();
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
assert.deepEqual(sqlite.query('PRAGMA foreign_key_check').all(), []);
disconnect();
sqlite.close();
console.log('Workout storage checks passed');
