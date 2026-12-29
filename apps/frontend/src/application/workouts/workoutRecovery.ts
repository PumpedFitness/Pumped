import {
  readDraft,
  checkpointDraft,
  observeRestDefaults,
} from '@/data/local/workouts/draft';
import { useCurrentWorkoutStore as store } from '@/stores/currentWorkoutStore';
import { encodeDraft, decodeDraft } from '@/stores/draftCodec';

export function connectWorkoutRecovery(
  report: (problem: 'read' | 'write') => void,
) {
  const saved = readDraft();
  if (saved && !store.getState().currentWorkout) {
    try {
      store.setState({ currentWorkout: decodeDraft(saved) });
    } catch (error) {
      console.error('Cannot restore workout draft', error);
      report('read');
    }
  }
  const stopDefaults = observeRestDefaults(restDefaults =>
    store.setState({ restDefaults }),
  );
  let failed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function persist() {
    clearTimeout(timer);
    timer = undefined;
    const { currentWorkout } = store.getState();
    try {
      checkpointDraft(currentWorkout ? encodeDraft(currentWorkout) : null);
      failed = false;
    } catch (error) {
      console.error('Cannot persist workout change', error);
      if (!failed) report('write');
      failed = true;
    }
  }
  function flush() {
    if (timer !== undefined || failed) persist();
  }
  const stop = store.subscribe(
    ({ currentWorkout: next }, { currentWorkout: prev }) => {
      if (next === prev) return;
      // Coalesce typing only. Start, discard, pause, structural edits and set
      // completion are durability boundaries, even during a burst of edits.
      if (
        !next ||
        !prev ||
        next.id !== prev.id ||
        next.pausedAt !== prev.pausedAt ||
        next.exercises.length !== prev.exercises.length ||
        next.exercises.some((exercise, i) => {
          const old = prev.exercises[i];
          return (
            exercise !== old &&
            (exercise.id !== old.id ||
              exercise.exerciseId !== old.exerciseId ||
              exercise.supersetId !== old.supersetId ||
              exercise.sets.length !== old.sets.length ||
              exercise.sets.some(
                (set, j) =>
                  set.id !== old.sets[j].id ||
                  set.isDone !== old.sets[j].isDone,
              ))
          );
        })
      ) {
        persist();
        return;
      }
      // A fixed window bounds loss even when typing continuously.
      timer ??= setTimeout(persist, 200);
    },
  );
  return {
    flush,
    disconnect() {
      stop();
      stopDefaults();
      flush();
    },
  };
}
