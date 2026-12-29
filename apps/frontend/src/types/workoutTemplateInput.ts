import type { SetTypeId, WorkoutTemplateColor } from './enums';
import type { IconName } from '@pumped/ui/icons/ClayIcon';
import type { ProgressionGoal } from './setType';
import type { SetFieldValue, WorkoutTemplateSuperset } from './workout';
export type WorkoutTemplateSetInput = {
  setType: SetTypeId;
  restSeconds?: number | null;
  progressionGoal?: ProgressionGoal | null;
  fieldValues?: SetFieldValue[];
};

export type WorkoutTemplateExerciseInput = {
  exerciseId: string;
  typeId?: string | null;
  color?: WorkoutTemplateColor | null;
  /** Client-side key matching a `supersets` entry, not a row id — the save
   *  re-mints row ids, so membership is resolved through that key. */
  supersetId?: string | null;
  goal?: string | null;
  notes?: string | null;
  sets: WorkoutTemplateSetInput[];
};

export type SaveWorkoutTemplateInput = {
  id?: string;
  name: string;
  description?: string | null;
  color?: WorkoutTemplateColor;
  icon?: IconName | null;
  picture?: string | null;
  exercises: WorkoutTemplateExerciseInput[];
  supersets?: WorkoutTemplateSuperset[];
};
