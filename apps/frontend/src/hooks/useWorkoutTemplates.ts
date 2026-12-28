import { useCallback } from 'react';
import {
  deleteWorkoutTemplate,
  listWorkoutTemplates,
  saveWorkoutTemplate,
  type SaveWorkoutTemplateInput,
} from '@/data/local/workouts/templates';
import { sharedQuery } from './sharedQuery';
import { useTableVersion } from '@/data/local/tableVersions';
import {
  workoutTemplateSupersets,
  workoutTemplateExercises,
  workoutTemplateSets,
  workoutTemplates,
} from '@/data/local/schema';
import type { ExerciseOption } from '@/types/exercise';
import type { WorkoutTemplate } from '@/types/workout';
import { useExerciseOptions } from './useExerciseOptions';

type UseWorkoutTemplatesResult = {
  templates: WorkoutTemplate[];

  exerciseOptions: ExerciseOption[];
  saveTemplate: (input: SaveWorkoutTemplateInput) => WorkoutTemplate;
  deleteTemplate: (templateId: string) => void;
};

const readTemplates = sharedQuery<WorkoutTemplate[]>();

export function useWorkoutTemplates(): UseWorkoutTemplatesResult {
  const version = useTableVersion(
    workoutTemplates,
    workoutTemplateExercises,
    workoutTemplateSets,
    workoutTemplateSupersets,
  );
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
