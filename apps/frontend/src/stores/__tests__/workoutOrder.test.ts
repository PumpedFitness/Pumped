import { useCurrentWorkoutStore } from '../currentWorkoutStore';

jest.mock('expo-crypto', () => {
  let id = 0;
  return { randomUUID: () => String(++id) };
});
jest.mock('@/i18n', () => ({ i18n: { t: (key: string) => key } }));

const store = useCurrentWorkoutStore;
const exercises = () => store.getState().currentWorkout!.exercises;

it('keeps logged sets and their hidden fields through grouping, moving, replacing and splitting', () => {
  const actions = store.getState();
  actions.startEmptyWorkout('Sample');
  actions.updateExercises(['press', 'row', 'curl']);
  const first = exercises()[0];
  actions.addSet(first.id);
  const set = first.sets[0];
  actions.updateSet(first.id, set.id, {
    fieldValues: [{ fieldId: 'reps', number: 8 }],
    hiddenValues: new Map([['effort', { fieldId: 'rpe', number: 9 }]]),
  });
  actions.toggleSetDone(first.id, set.id, []);
  const logged = exercises()[0].sets[0];
  expect(logged.isDone).toBe(true);
  actions.changeBlocks({ kind: 'combine', from: 1, to: 0 });
  expect(exercises().map(item => item.sets.length)).toEqual([4, 4, 3]);
  expect(exercises()[1].sets[3].isDone).toBe(false);
  actions.changeBlocks({ kind: 'move', from: 0, to: 1 });
  expect(exercises().map(item => item.exerciseId)).toEqual([
    'curl',
    'press',
    'row',
  ]);
  actions.replaceExercise('press', 'row');
  expect(exercises()[1].exerciseId).toBe('press');
  actions.replaceExercise('press', 'fly');
  expect(exercises()[1].exerciseId).toBe('fly');
  expect(exercises()[1].supersetId).toBeTruthy();
  expect(exercises()[1].supersetId).toBe(exercises()[2].supersetId);
  actions.changeBlocks({ kind: 'split', from: 1 });
  expect(exercises().every(item => item.supersetId === null)).toBe(true);
  expect(exercises()[1].sets[0]).toEqual(logged);
});
