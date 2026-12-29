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
  const stop = store.subscribe(({ currentWorkout }, prev) => {
    if (currentWorkout === prev.currentWorkout) return;
    try {
      checkpointDraft(currentWorkout ? encodeDraft(currentWorkout) : null);
      failed = false;
    } catch (error) {
      console.error('Cannot persist workout change', error);
      if (!failed) report('write');
      failed = true;
    }
  });
  return () => {
    stop();
    stopDefaults();
  };
}
