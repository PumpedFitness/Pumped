import { workoutSessions } from '@/data/local/schema';
import { localDayStart } from '@/domain/schedules/scheduleResolution';
import { useCallback, useMemo } from 'react';
import {
  deleteWorkoutSession,
  listCompletedWorkouts,
  historySummary,
  recordInputs,
} from '@/data/local/workouts/sessions';
import type { HistoryWindow } from '@/data/local/workouts/historyFilter';
import { sharedQuery } from '@/hooks/sharedQuery';
import { useTableQuery, useTableVersion } from '@/data/local/tableVersions';
import {
  historyTables,
  heartRateTables,
} from '@/data/local/workouts/queryTables';

import {
  buildWorkoutHistoryItem,
  type WorkoutHistoryItem,
} from '@/domain/workouts/historyItem';
import {
  performedSetVolume,
  resolveSetWeightReps,
} from '@/data/local/sets/setTypes';
import type { ExerciseOption } from '@/types/exercise';
import type { WorkoutSessionDetails } from '@/types/workout';
import { useExerciseOptions } from '@/hooks/exercises/useExerciseOptions';
import {
  workoutRecordsBySet,
  orderedWorkoutRecords,
  type RecordWorkout,
} from '@/domain/workouts/workoutRecordCounts';
import { loadWorkoutHeartRateAverages } from '@/data/local/workouts/workoutHeartRate';

function buildExerciseMap(
  exerciseOptions: ExerciseOption[],
): Map<string, ExerciseOption> {
  return new Map(
    exerciseOptions.map(exercise => [exercise.id, exercise] as const),
  );
}

type UseWorkoutHistoryResult = {
  workouts: WorkoutHistoryItem[];
  deleteWorkout: (workoutId: string) => void;
};

function* asRecords(
  sessions: ReturnType<typeof recordInputs> | WorkoutSessionDetails[],
): Generator<RecordWorkout> {
  for (const { id, startedAt, endedAt, sets } of sessions) {
    yield {
      id,
      startedAt,
      endedAt,
      sets: sets.map(set => {
        const { weight, reps } = resolveSetWeightReps(set);
        return {
          exerciseId: set.exerciseId,
          id: set.id,
          weightKg: weight,
          reps,
        };
      }),
    };
  }
}

const readRecords = sharedQuery<ReturnType<typeof workoutRecordsBySet>>();

function loadCompletedHistory(
  exerciseOptions: ExerciseOption[],
  version: number,
  range?: HistoryWindow | { limit: number },
) {
  const exerciseById = buildExerciseMap(exerciseOptions);
  const sessions = listCompletedWorkouts(range);
  if (!sessions.length) return [];
  // PRs depend on earlier months. Share one index across pages and full-history consumers.
  const recordCounts = readRecords([version], () =>
    range
      ? orderedWorkoutRecords(asRecords(recordInputs()))
      : workoutRecordsBySet([...asRecords(sessions)]),
  );
  return sessions.map(session =>
    buildWorkoutHistoryItem(
      session,
      exerciseById,
      recordCounts.get(session.id) ?? new Map(),
      performedSetVolume,
    ),
  );
}

const readPage = sharedQuery<WorkoutHistoryItem[]>();
const readHistory = sharedQuery<WorkoutHistoryItem[]>();
const readHeartRates =
  sharedQuery<ReturnType<typeof loadWorkoutHeartRateAverages>>();

export function useHistorySummary() {
  return useTableQuery([workoutSessions], historySummary);
}

export function useWorkoutHistory(
  range?: HistoryWindow | { limit: number },
): UseWorkoutHistoryResult {
  const exerciseOptions = useExerciseOptions();
  const version = useTableVersion(...historyTables);
  const key =
    range && ('limit' in range ? [range.limit] : [range.from, range.until]);
  const history = (range ? readPage : readHistory)(
    [version, exerciseOptions, ...(key ?? [])],
    () => loadCompletedHistory(exerciseOptions, version, range),
  );
  const healthVersion = useTableVersion(...heartRateTables);
  const heartRates = readHeartRates([healthVersion, ...(key ?? [])], () =>
    loadWorkoutHeartRateAverages(range),
  );
  const workouts = useMemo(
    () =>
      history.map(workout => ({
        ...workout,
        averageHeartRate: heartRates.get(workout.id) ?? null,
      })),
    [history, heartRates],
  );

  const deleteWorkout = useCallback(
    (workoutId: string) => deleteWorkoutSession(workoutId),
    [],
  );

  return { workouts, deleteWorkout };
}

export function useDashboardHistory(day: number, templateId?: string) {
  const exercises = useExerciseOptions();
  return useTableQuery(
    historyTables,
    () => {
      const byId = buildExerciseMap(exercises);
      // Include the start of the preceding day to cover DST in rolling weeks.
      return listCompletedWorkouts({
        since: localDayStart(day - 50),
        templateId,
      }).map(session =>
        buildWorkoutHistoryItem(session, byId, new Map(), performedSetVolume),
      );
    },
    [day, templateId, exercises],
  );
}
