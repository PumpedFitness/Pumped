import { filterExercises } from '../exerciseFilter';
import type { ExerciseOption } from '@/types/exercise';

jest.mock('@/data/local/seed/standardExercises', () => ({
  standardMedia: () => undefined,
}));

test('matches exercise names before incidental mentions and preserves ranking within a tier', () => {
  const exercise = (
    name: string,
    description: string | null = null,
  ): ExerciseOption => ({
    name,
    id: name,
    description,
    typeId: null,
    typeName: null,
    picture: null,
    muscleGroupIds: [],
    muscleGroupNames: ['Chest'],
  });
  const back = exercise('Back Extension', 'Lie on a bench');
  const press = exercise('Barbell Bench Press');
  const incline = exercise('Incline Bench Press');
  const exact = exercise('Bench');
  const options = [back, press, incline, exact];
  expect(filterExercises(options, ' BENCH ')).toEqual([
    exact,
    press,
    incline,
    back,
  ]);
  expect(filterExercises(options, 'chest')).toEqual(options);
  expect(filterExercises(options, '  ')).toBe(options);
});
