import { useCallback } from 'react';
import { i18n } from '@/i18n';
import { getWorkoutTemplate } from '@/data/local/workouts/templates';
import { useCurrentWorkoutStore } from '@/stores/currentWorkoutStore';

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
