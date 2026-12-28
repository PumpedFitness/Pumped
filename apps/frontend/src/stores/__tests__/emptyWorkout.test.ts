import {
  canFinishCurrentWorkout,
  completedWorkoutSnapshot,
} from '../currentWorkoutModel';
import { useCurrentWorkoutStore } from '../currentWorkoutStore';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
jest.mock('@/i18n', () => ({ i18n: { t: (key: string) => key } }));
jest.mock('@/data/local/sets/setTypes', () => ({
  getSetTypeWithFields: () => null,
}));
jest.mock('@/components/workout/workoutTemplatePresentation', () => ({}));

test('a blank workout accepts exercises and cannot overwrite a running session', () => {
  const store = useCurrentWorkoutStore;
  store.getState().startEmptyWorkout('Workout');
  expect(store.getState().currentWorkout).toMatchObject({
    name: 'Workout',
    workoutTemplateId: null,
    exercises: [],
    supersets: [],
  });
  store.getState().updateExercises(['press']);
  const active = store.getState().currentWorkout;
  expect(active?.exercises[0].exerciseId).toBe('press');
  expect(() => store.getState().startEmptyWorkout('Another')).toThrow();
  expect(store.getState().currentWorkout).toBe(active);
});

test('early finish omits unchecked sets and empty exercises without modifying the draft', () => {
  const store = useCurrentWorkoutStore;
  store.getState().discardWorkout();
  store.getState().startEmptyWorkout('Workout');
  store.getState().updateExercises(['press', 'curl']);
  const draft = store.getState().currentWorkout!;
  expect(canFinishCurrentWorkout(draft, () => [])).toBe(false);
  const partial = {
    ...draft,
    exercises: draft.exercises.map((exercise, i) => ({
      ...exercise,
      sets: exercise.sets.map((set, j) => ({
        ...set,
        isDone: i === 1 && j === 1,
      })),
    })),
  };
  expect(canFinishCurrentWorkout(partial, () => [])).toBe(true);
  const saved = completedWorkoutSnapshot(partial);
  expect(saved.exercises).toMatchObject([
    { exerciseId: 'curl', position: 0, sets: [{ position: 0, isDone: true }] },
  ]);
  expect(partial.exercises[1].sets).toHaveLength(3);
});
