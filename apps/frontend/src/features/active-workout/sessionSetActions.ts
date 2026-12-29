import type { WeightUnit } from '@/data/local/schema/userProfile';
import type {
  CurrentWorkoutSet,
  UpdateCurrentWorkoutSetInput,
} from '@/domain/workouts/currentWorkoutModel';
import type { SetTypeWithFields } from '@/types/setType';
import type { SetTypeOption } from '@/components/exercise/set-table';
export type SessionSetActions = {
  weightUnit: WeightUnit;
  setTypeOptions: SetTypeOption[];
  setTypesById: Map<string, SetTypeWithFields>;
  onCreateSetType: (name: string) => string;
  updateSet: (
    exerciseId: string,
    setId: string,
    values: UpdateCurrentWorkoutSetInput,
  ) => void;
  toggleSetDone: (exerciseId: string, setId: string) => boolean;
  onSetLogged: (restSeconds: number, sourceSetId?: string) => void;
  activeRestSetId: string | null;
  removeSet: (exerciseId: string, setId: string) => void;
};

// Capture completion before toggling so undoing a set never starts a rest.
export function logSessionSet(
  exercise: {
    id: string;
    sets: readonly Pick<CurrentWorkoutSet, 'id' | 'isDone' | 'restSeconds'>[];
  },
  setId: string,
  toggleSetDone: SessionSetActions['toggleSetDone'],
  onSetLogged: SessionSetActions['onSetLogged'],
) {
  const set = exercise.sets.find(item => item.id === setId);
  const wasDone = set?.isDone ?? false;
  const ok = toggleSetDone(exercise.id, setId);
  if (ok && !wasDone && set?.restSeconds && set.restSeconds > 0) {
    onSetLogged(set.restSeconds, set.id);
  }
  return ok;
}
