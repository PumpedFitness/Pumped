import { useTableQuery } from '@/data/local/tableVersions';
import {
  performedSets,
  workoutSessions,
  setTypeFields,
} from '@/data/local/schema';
import { resolveSetWeightReps } from '@/data/local/sets/setTypes';
import { completedExerciseSessions } from '@/data/local/workouts/exerciseHistory';
import { exerciseAnalytics } from '@/domain/analytics/exerciseAnalytics';

export function useExerciseAnalytics(exerciseId: string) {
  return useTableQuery(
    [workoutSessions, performedSets, setTypeFields],
    () =>
      exerciseAnalytics(
        completedExerciseSessions(exerciseId),
        resolveSetWeightReps,
      ),
    [exerciseId],
  );
}
