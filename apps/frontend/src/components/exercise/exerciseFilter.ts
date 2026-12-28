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

  // Keep the original order (including library usage ranking) within each tier.
  const exact: ExerciseOption[] = [];
  const names: ExerciseOption[] = [];
  const metadata: ExerciseOption[] = [];
  for (const exercise of options) {
    const name = exercise.name.toLocaleLowerCase();
    if (name === normalized) exact.push(exercise);
    else if (name.includes(normalized)) names.push(exercise);
    else if (
      exerciseSearchText(exercise).toLocaleLowerCase().includes(normalized)
    ) {
      metadata.push(exercise);
    }
  }
  return [...exact, ...names, ...metadata];
}
