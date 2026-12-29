import { randomUUID } from 'expo-crypto';
import { i18n } from '@/i18n';
import type { WorkoutTemplateColor } from '@/types/enums';
import type { WorkoutTemplate, WorkoutTemplateExercise } from '@/types/workout';
import type {
  CurrentWorkout,
  CurrentWorkoutExercise,
  CurrentWorkoutSet,
} from '@/domain/workouts/currentWorkoutModel';
import { snapshotActualsFromTargets } from '@/domain/sets/fieldValues';
import { uniqueBy } from '@/utils/dedupe';
export function createCurrentWorkoutSet(
  position: number,
  restSeconds: number | null,
): CurrentWorkoutSet {
  const setType = 'NORMAL';
  return {
    id: randomUUID(),
    sourceTemplateSetId: null,
    position,
    setType,
    restSeconds,
    progressionGoal: null,
    fieldValues: [],
    isDone: false,
    performedAt: null,
  };
}

export function createCurrentWorkoutExercise(
  exerciseId: string,
  position: number,
  color: WorkoutTemplateColor,
  rest: number | null,
): CurrentWorkoutExercise {
  return {
    id: randomUUID(),
    sourceTemplateExerciseId: null,
    sourceTemplateExercise: null,
    exerciseId,
    position,
    color,
    supersetId: null,
    goal: null,
    notes: null,
    sets: [
      createCurrentWorkoutSet(0, rest),
      createCurrentWorkoutSet(1, rest),
      createCurrentWorkoutSet(2, rest),
    ],
  };
}

function snapshotTemplateSet(
  set: WorkoutTemplateExercise['sets'][number],
  defaults: ReadonlyMap<string, number | null>,
): CurrentWorkoutSet {
  return {
    id: randomUUID(),
    sourceTemplateSetId: set.id,
    position: set.position,
    setType: set.setType,
    restSeconds: defaults.get(set.setType) ?? null,
    progressionGoal: set.progressionGoal,
    fieldValues: snapshotActualsFromTargets(set.fieldValues),
    isDone: false,
    performedAt: null,
  };
}

export function createTemplateSnapshot(
  template: WorkoutTemplate,
  defaults: ReadonlyMap<string, number | null>,
): CurrentWorkoutExercise[] {
  // One placement per exercise: the picker cannot select the same exercise
  // twice, and both the draft and this snapshot key on `exerciseId`. Supersets
  // do not change that — each member is a distinct exercise.
  const exercises = uniqueBy(
    template.exercises,
    exercise => exercise.exerciseId,
  );
  return exercises.map(exercise => ({
    id: randomUUID(),
    sourceTemplateExerciseId: exercise.id,
    sourceTemplateExercise: exercise,
    exerciseId: exercise.exerciseId,
    position: exercise.position,
    color: exercise.color ?? template.color,
    supersetId: exercise.supersetId,
    goal: exercise.goal,
    notes: exercise.notes,
    sets: exercise.sets.map(set => snapshotTemplateSet(set, defaults)),
  }));
}

export function requireCurrentWorkout(
  currentWorkout: CurrentWorkout | null,
): CurrentWorkout {
  if (!currentWorkout) {
    throw new Error(i18n.t('errors.noWorkoutInProgress'));
  }
  return currentWorkout;
}
