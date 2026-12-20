import { standardMedia } from '@/data/local/seed/standardExercises';
import type { ExerciseOption } from '@/types/exercise';

export function exerciseSearchText(exercise: ExerciseOption) {
  return [
    exercise.name,
    standardMedia(exercise)?.hevyName ?? '',
    exercise.description ?? '',
    exercise.typeName ?? '',
    ...exercise.muscleGroupNames,
  ].join(' ');
}

export function filterExercises(
  options: ExerciseOption[],
  query: string,
): ExerciseOption[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) {
    return options;
  }

  return options.filter(exercise =>
    exerciseSearchText(exercise).toLocaleLowerCase().includes(normalized),
  );
}
