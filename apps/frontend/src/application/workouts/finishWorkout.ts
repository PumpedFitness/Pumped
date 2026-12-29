import { requireCurrentWorkout } from '@/stores/workoutDraft';
import { i18n } from '@/i18n';
import type { SaveWorkoutTemplateInput } from '@/types/workoutTemplateInput';
import { getWorkoutTemplate } from '@/data/local/workouts/templates';
import { saveCompletedWorkout } from '@/data/local/workouts/sessions';
import {
  getSetTypeFieldDefs,
  resolveSetWeightReps,
} from '@/data/local/sets/setTypes';
import {
  type CurrentWorkout,
  buildTemplateSyncInput,
  completedWorkoutSnapshot,
  currentWorkoutElapsedMs,
  canFinishCurrentWorkout,
} from '@/domain/workouts/currentWorkoutModel';
import { useCurrentWorkoutStore } from '@/stores/currentWorkoutStore';
import type { WorkoutFinishSummary } from '@/types/workout';
type FinishCurrentWorkoutInput = {
  updateTemplate?: boolean;
};

function buildFinishSummary(
  workout: CurrentWorkout,
  sessionId: string,
  endedAt: number,
): WorkoutFinishSummary {
  const sets = workout.exercises.flatMap(exercise => exercise.sets);
  return {
    workoutId: sessionId,
    name: workout.name,
    durationMs: currentWorkoutElapsedMs(workout, endedAt),
    exerciseCount: workout.exercises.length,
    setCount: sets.length,
    totalVolumeKg: sets.reduce((total, set) => {
      const { weight, reps } = resolveSetWeightReps(set);
      return total + (weight ?? 0) * reps;
    }, 0),
  };
}

export function finishWorkout(
  input?: FinishCurrentWorkoutInput,
): WorkoutFinishSummary {
  const draft = requireCurrentWorkout(
    useCurrentWorkoutStore.getState().currentWorkout,
  );
  if (!canFinishCurrentWorkout(draft, getSetTypeFieldDefs)) {
    throw new Error(i18n.t('errors.completeOneSet'));
  }
  const workout = completedWorkoutSnapshot(draft);
  let sync: SaveWorkoutTemplateInput | undefined;
  if (input?.updateTemplate) {
    if (!workout.workoutTemplateId) {
      throw new Error(i18n.t('errors.templateNotFound'));
    }
    const template = getWorkoutTemplate(workout.workoutTemplateId);
    if (!template) {
      throw new Error(i18n.t('errors.templateNotFound'));
    }
    sync = buildTemplateSyncInput(draft, template);
  }
  const endedAt = Date.now();
  const sessionId = saveCompletedWorkout(
    {
      id: workout.id,
      workoutTemplateId: workout.workoutTemplateId,
      name: workout.name,
      startedAt: workout.startedAt,
      endedAt,
      notes: null,
      color: workout.color,
      icon: workout.icon,
      picture: workout.picture,
      sets: workout.exercises.flatMap(exercise =>
        exercise.sets.map(set => ({
          exerciseId: exercise.exerciseId,
          exercisePosition: exercise.position,
          setPosition: set.position,
          supersetId: exercise.supersetId,
          setType: set.setType,
          restSeconds: set.restSeconds,
          fieldValues: set.fieldValues,
          performedAt: set.performedAt ?? Date.now(),
        })),
      ),
    },
    sync,
  );
  useCurrentWorkoutStore.getState().discardWorkout();
  return buildFinishSummary(workout, sessionId, endedAt);
}
