import { useCallback, useMemo } from 'react';
import {
  deleteWorkoutSession,
  listCompletedWorkouts,
  historySummary,
  recordInputs,
  type HistoryWindow,
} from '@/data/local/workouts/sessions';
import { sharedQuery } from '@/hooks/sharedQuery';
import { useTableQuery, useTableVersion } from '@/data/local/tableVersions';
import {
  setTypeFields,
  healthRawSample,
  performedSets,
  workoutSessions,
} from '@/data/local/schema';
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
  range?: HistoryWindow,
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
  range?: HistoryWindow,
): UseWorkoutHistoryResult {
  const exerciseOptions = useExerciseOptions();
  const version = useTableVersion(
    workoutSessions,
    performedSets,
    setTypeFields,
  );
  const history = (range ? readPage : readHistory)(
    [version, exerciseOptions, range?.from, range?.until],
    () => loadCompletedHistory(exerciseOptions, version, range),
  );
  const healthVersion = useTableVersion(workoutSessions, healthRawSample);
  const heartRates = readHeartRates(
    [healthVersion],
    loadWorkoutHeartRateAverages,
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
