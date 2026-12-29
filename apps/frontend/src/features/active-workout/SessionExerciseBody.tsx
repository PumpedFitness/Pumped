import { logSessionSet, type SessionSetActions } from './sessionSetActions';
import { memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useProgressionSuggestion } from '@/hooks/sets/useProgressionSuggestion';
import type {
  CurrentWorkoutExercise,
  CurrentWorkoutSet,
  UpdateCurrentWorkoutSetInput,
} from '@/domain/workouts/currentWorkoutModel';
import { ExerciseSetTable } from '@/components/exercise/set-table';
import { requestRemoveSet } from './currentWorkoutConfirm';
import { effectiveTemplateExercise } from './sessionTemplateExercise';

type SessionExerciseBodyProps = SessionSetActions & {
  exercise: CurrentWorkoutExercise;
  addSet: (exerciseId: string) => void;
  // Set for a superset member. `currentSetId` is decided by the block, which is
  // the only place that knows the round-major order; `addSetLabel` reads
  // "Add round" because a set here is one round for the whole group.
  currentSetId?: string | null;
  addSetLabel?: string;
  /** Hidden on every superset member but the last: one button adds a round to
   *  the whole group, so repeating it under each exercise reads as a choice
   *  that isn't there. */
  hideAddSet?: boolean;
  /** How many exercises share this member's superset; drives the round-removal
   *  confirmation. Passed as a number, not a resolver, so memo still holds. */
  supersetMemberCount?: number;
};

function repeatSuggestedSets<T>(sets: T[], count: number): T[] {
  if (sets.length >= count) {
    return sets.slice(0, count);
  }
  const lastSet = sets[sets.length - 1];
  if (!lastSet) {
    return [];
  }
  return Array.from({ length: count }, (_, index) => sets[index] ?? lastSet);
}

export const SessionExerciseBody = memo(function SessionExerciseBody({
  exercise,
  weightUnit,
  setTypeOptions,
  setTypesById,
  onCreateSetType,
  updateSet,
  toggleSetDone,
  onSetLogged,
  activeRestSetId,
  removeSet,
  addSet,
  currentSetId,
  addSetLabel,
  hideAddSet,
  supersetMemberCount,
}: SessionExerciseBodyProps) {
  const { t } = useTranslation();
  const progression = useProgressionSuggestion({
    exerciseId: exercise.exerciseId,
    templateExercise: effectiveTemplateExercise(exercise),
  });
  const suggestedSets = useMemo(
    () => repeatSuggestedSets(progression.suggestedSets, exercise.sets.length),
    [exercise.sets.length, progression.suggestedSets],
  );

  const handleChangeSet = useCallback(
    (setId: string, values: UpdateCurrentWorkoutSetInput) =>
      updateSet(exercise.id, setId, values),
    [updateSet, exercise.id],
  );
  const handleAddSet = useCallback(
    () => addSet(exercise.id),
    [addSet, exercise.id],
  );
  // Capture the set's pre-toggle state so we know it became done (not undone)
  // and what rest it carries — the toggle itself only returns a success
  // boolean. Whether that rest actually starts is decided upstream.
  const handleToggleSetDone = useCallback(
    (setId: string) => {
      return logSessionSet(exercise, setId, toggleSetDone, onSetLogged);
    },
    [exercise, toggleSetDone, onSetLogged],
  );
  const handleRemoveSet = useCallback(
    (set: CurrentWorkoutSet) =>
      requestRemoveSet(t, exercise, set, removeSet, supersetMemberCount),
    [t, exercise, removeSet, supersetMemberCount],
  );

  return (
    <>
      <ExerciseSetTable
        sets={exercise.sets}
        suggestedSets={suggestedSets}
        setTypeOptions={setTypeOptions}
        setTypesById={setTypesById}
        weightUnit={weightUnit}
        currentSetId={currentSetId}
        addSetLabel={addSetLabel}
        onCreateSetType={onCreateSetType}
        onAddSet={hideAddSet ? undefined : handleAddSet}
        onChangeSet={handleChangeSet}
        onToggleSetDone={handleToggleSetDone}
        onRemoveSet={handleRemoveSet}
        activeRestSetId={activeRestSetId}
        animateLayout={false}
      />
    </>
  );
});
