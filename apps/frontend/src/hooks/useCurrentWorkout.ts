import { useCallback, useMemo } from 'react';
import { i18n } from '@/i18n';
import {
  getWorkoutTemplate,
  WORKOUT_TEMPLATE_TABLES,
} from '@/data/local/workouts/templates';
import { getSetTypeFieldDefs } from '@/data/local/sets/setTypes';
import { useTableQuery } from '@/data/local/tableVersions';

import {
  hasWorkoutStructureChanged,
  canFinishCurrentWorkout,
} from '@/stores/currentWorkoutModel';
import { useCurrentWorkoutStore } from '@/stores/currentWorkoutStore';
import { useExerciseOptions } from './useExerciseOptions';

import { finishWorkout } from './finishWorkout';
export function useWorkoutLauncher() {
  const currentWorkout = useCurrentWorkoutStore(state => state.currentWorkout);
  const startWorkout = useCurrentWorkoutStore(state => state.startWorkout);
  const startTemplateWorkout = useCallback(
    (workoutTemplateId: string) => {
      if (useCurrentWorkoutStore.getState().currentWorkout) {
        throw new Error(i18n.t('errors.workoutAlreadyInProgress'));
      }
      const template = getWorkoutTemplate(workoutTemplateId);
      if (!template) {
        throw new Error(i18n.t('errors.templateNotFound'));
      }
      startWorkout(template, template.id);
    },
    [startWorkout],
  );

  const startPrivateWorkout = useCallback(
    (template: Parameters<typeof startWorkout>[0]) => {
      if (useCurrentWorkoutStore.getState().currentWorkout) {
        throw new Error(i18n.t('errors.workoutAlreadyInProgress'));
      }
      startWorkout(template, null);
    },
    [startWorkout],
  );

  return { currentWorkout, startTemplateWorkout, startPrivateWorkout };
}
export function useCurrentWorkout() {
  const currentWorkout = useCurrentWorkoutStore(state => state.currentWorkout);
  const discardWorkout = useCurrentWorkoutStore(state => state.discardWorkout);
  const updateSet = useCurrentWorkoutStore(state => state.updateSet);
  const toggleSetDoneAction = useCurrentWorkoutStore(
    state => state.toggleSetDone,
  );
  const addSet = useCurrentWorkoutStore(state => state.addSet);
  const removeSet = useCurrentWorkoutStore(state => state.removeSet);
  const updateExercises = useCurrentWorkoutStore(
    state => state.updateExercises,
  );
  const removeExercise = useCurrentWorkoutStore(state => state.removeExercise);
  const pauseWorkout = useCurrentWorkoutStore(state => state.pauseWorkout);
  const resumeWorkout = useCurrentWorkoutStore(state => state.resumeWorkout);
  const exerciseOptions = useExerciseOptions();
  // Keyed on the template id, not the whole `currentWorkout` object: the draft
  // gets a fresh identity on every set edit, but its source template is
  // immutable mid-session, so re-reading it (N+2 sync SQLite queries) per edit
  // is pure waste. `useTableVersion` still busts the cache on a real template
  // write (e.g. the "update template" save in finishWorkout).
  const sourceTemplate = useTableQuery(
    [...WORKOUT_TEMPLATE_TABLES],
    () =>
      currentWorkout?.workoutTemplateId
        ? getWorkoutTemplate(currentWorkout.workoutTemplateId)
        : null,
    [currentWorkout?.workoutTemplateId],
  );

  // Resolve the set's type fields (built-in or custom) before delegating to the
  // store, which gates completion on them. Keeps DB reads out of the store.
  const toggleSetDone = useCallback(
    (exerciseId: string, setId: string) => {
      const workout = useCurrentWorkoutStore.getState().currentWorkout;
      const set = workout?.exercises
        .find(exercise => exercise.id === exerciseId)
        ?.sets.find(item => item.id === setId);
      const fields = set ? getSetTypeFieldDefs(set.setType) : [];
      return toggleSetDoneAction(exerciseId, setId, fields);
    },
    [toggleSetDoneAction],
  );

  const canFinish = useMemo(
    () =>
      currentWorkout
        ? canFinishCurrentWorkout(currentWorkout, getSetTypeFieldDefs)
        : false,
    [currentWorkout],
  );
  const structureChanged = useMemo(
    () =>
      currentWorkout && sourceTemplate
        ? hasWorkoutStructureChanged(currentWorkout, sourceTemplate)
        : false,
    [currentWorkout, sourceTemplate],
  );

  return {
    currentWorkout,
    exerciseOptions,

    discardWorkout,
    finishWorkout,
    updateSet,
    toggleSetDone,
    addSet,
    removeSet,
    updateExercises,
    removeExercise,
    pauseWorkout,
    resumeWorkout,
    canFinish,
    structureChanged,
  };
}
