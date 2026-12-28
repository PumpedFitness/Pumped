import { useCurrentWorkoutStore } from '../currentWorkoutStore';
import {
  workoutDrop,
  ROW_HEIGHT,
} from '@/screens/schedule/current-workout/components/workoutDrop';

jest.mock('expo-crypto', () => {
  let id = 0;
  return { randomUUID: () => String(++id) };
});
jest.mock('@/i18n', () => ({ i18n: { t: (key: string) => key } }));
jest.mock('@/data/local/sets/setTypes', () => ({
  getSetTypeWithFields: () => null,
}));
jest.mock('@/components/workout/workoutTemplatePresentation', () => ({}));

const store = useCurrentWorkoutStore;
const exercises = () => store.getState().currentWorkout!.exercises;

it('distinguishes dropping on a row from dropping in a gap', () => {
  expect(workoutDrop(0, 0, 3)).toBeNull();
  expect(workoutDrop(0, ROW_HEIGHT, 3)).toMatchObject({
    kind: 'combine',
    to: 1,
  });
  expect(workoutDrop(0, ROW_HEIGHT * 1.5, 3)).toMatchObject({
    kind: 'move',
    to: 1,
  });
  expect(workoutDrop(2, -ROW_HEIGHT * 2.5, 3)).toMatchObject({
    kind: 'move',
    to: 0,
  });
});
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
