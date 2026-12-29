import { Alert } from 'react-native';
import type { TFunction } from 'i18next';
import type { useCurrentWorkout } from '@/features/active-workout/useCurrentWorkout';
import type {
  CurrentWorkoutExercise,
  CurrentWorkoutSet,
} from '@/domain/workouts/currentWorkoutModel';

type RemoveSet = ReturnType<typeof useCurrentWorkout>['removeSet'];
type RemoveExercise = ReturnType<typeof useCurrentWorkout>['removeExercise'];

// Resolves true once the set is removed, false if the user cancels — so a
// swipe-to-delete row can spring back instead of vanishing on a declined
// confirmation. Done sets prompt; not-yet-done sets remove immediately.
//
// A superset member always prompts, whatever the set's state: removing a set
// there removes the whole round, so sets disappear from exercises the user
// isn't looking at. That has to be said out loud.
export function requestRemoveSet(
  t: TFunction,
  exercise: CurrentWorkoutExercise,
  set: CurrentWorkoutSet,
  removeSet: RemoveSet,
  supersetMemberCount?: number,
): Promise<boolean> {
  const isSupersetRound =
    exercise.supersetId !== null && (supersetMemberCount ?? 0) > 1;
  if (!set.isDone && !isSupersetRound) {
    removeSet(exercise.id, set.id);
    return Promise.resolve(true);
  }
  const round = exercise.sets.findIndex(item => item.id === set.id) + 1;
  return new Promise<boolean>(resolve => {
    Alert.alert(
      isSupersetRound
        ? t('currentWorkout.superset.removeRoundTitle', { round })
        : t('currentWorkout.alerts.removeSetTitle'),
      isSupersetRound
        ? t('currentWorkout.superset.removeRoundBody', {
            count: supersetMemberCount ?? 0,
          })
        : t('currentWorkout.alerts.removeSetBody'),
      [
        {
          text: t('common.cancel'),
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: t('common.remove'),
          style: 'destructive',
          onPress: () => {
            removeSet(exercise.id, set.id);
            resolve(true);
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

// Same contract as requestRemoveSet: resolves false on cancel so the swipe row
// can restore. Only prompts when the exercise has completed sets to lose.
export function requestRemoveExercise(
  t: TFunction,
  exercise: CurrentWorkoutExercise,
  removeExercise: RemoveExercise,
): Promise<boolean> {
  const remove = () => removeExercise(exercise.id);
  if (!exercise.sets.some(set => set.isDone)) {
    remove();
    return Promise.resolve(true);
  }
  return new Promise<boolean>(resolve => {
    Alert.alert(
      t('currentWorkout.alerts.removeExerciseTitle'),
      t('currentWorkout.alerts.removeExerciseBody'),
      [
        {
          text: t('common.cancel'),
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: t('common.remove'),
          style: 'destructive',
          onPress: () => {
            remove();
            resolve(true);
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
