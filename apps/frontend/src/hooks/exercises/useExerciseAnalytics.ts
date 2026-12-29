import { useTableQuery } from '@/data/local/tableVersions';
import { historyTables } from '@/data/local/workouts/queryTables';

import { resolveSetWeightReps } from '@/data/local/sets/setTypes';
import { completedExerciseSessions } from '@/data/local/workouts/exerciseHistory';
import { exerciseAnalytics } from '@/domain/analytics/exerciseAnalytics';

export function useExerciseAnalytics(exerciseId: string) {
  return useTableQuery(
    historyTables,
    () =>
      exerciseAnalytics(
        completedExerciseSessions(exerciseId),
        resolveSetWeightReps,
      ),
    [exerciseId],
  );
}
