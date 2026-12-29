import type { CurrentWorkout } from '@/domain/workouts/currentWorkoutModel';

export function encodeDraft(workout: CurrentWorkout) {
  return JSON.stringify({ version: 1, workout }, (_, value: unknown) =>
    value instanceof Map ? [...value] : value,
  );
}

export function decodeDraft(payload: string): CurrentWorkout {
  const { version, workout } = JSON.parse(payload, (key, value: unknown) =>
    key === 'hiddenValues' && Array.isArray(value) ? new Map(value) : value,
  ) as { version: unknown; workout: CurrentWorkout };
  if (
    version !== 1 ||
    typeof workout?.id !== 'string' ||
    typeof workout.name !== 'string' ||
    !Number.isFinite(workout.pausedMs) ||
    !Number.isFinite(workout.startedAt) ||
    !Array.isArray(workout.supersets) ||
    !Array.isArray(workout.exercises) ||
    !workout.exercises.every(
      (exercise: CurrentWorkout['exercises'][number]) =>
        typeof exercise?.exerciseId === 'string' &&
        Array.isArray(exercise.sets) &&
        exercise.sets.every(
          set =>
            typeof set?.setType === 'string' &&
            Array.isArray(set.fieldValues) &&
            (set.hiddenValues === undefined || set.hiddenValues instanceof Map),
        ),
    )
  )
    throw new Error('Invalid workout checkpoint');
  return workout;
}
