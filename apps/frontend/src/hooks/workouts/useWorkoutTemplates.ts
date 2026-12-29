import { useCallback } from 'react';
import type { SaveWorkoutTemplateInput } from '@/types/workoutTemplateInput';
import {
  deleteWorkoutTemplate,
  listWorkoutTemplates,
  saveWorkoutTemplate,
  WORKOUT_TEMPLATE_TABLES,
} from '@/data/local/workouts/templates';
import { sharedQuery } from '@/hooks/sharedQuery';
import { useTableVersion } from '@/data/local/tableVersions';

import type { ExerciseOption } from '@/types/exercise';
import type { WorkoutTemplate } from '@/types/workout';
import { useExerciseOptions } from '@/hooks/exercises/useExerciseOptions';

type UseWorkoutTemplatesResult = {
  templates: WorkoutTemplate[];

  exerciseOptions: ExerciseOption[];
  saveTemplate: (input: SaveWorkoutTemplateInput) => WorkoutTemplate;
  deleteTemplate: (templateId: string) => void;
};

const readTemplates = sharedQuery<WorkoutTemplate[]>();

export function useWorkoutTemplates(): UseWorkoutTemplatesResult {
  const version = useTableVersion(...WORKOUT_TEMPLATE_TABLES);
  const templates = readTemplates([version], listWorkoutTemplates);
  const exerciseOptions = useExerciseOptions();

  // Writes notify table subscribers, so every reader re-renders — no manual
  // refresh needed.
  const saveTemplate = useCallback(
    (input: SaveWorkoutTemplateInput) => saveWorkoutTemplate(input),
    [],
  );
  const deleteTemplate = useCallback(
    (templateId: string) => deleteWorkoutTemplate(templateId),
    [],
  );

  return {
    templates,

    exerciseOptions,
    saveTemplate,
    deleteTemplate,
  };
}
