import { useCallback, useMemo } from 'react';
import {
  deleteWorkoutSession,
  getWorkoutSession,
  listWorkoutSessions,
} from '@/data/local/workouts/sessions';
import { sharedQuery } from './sharedQuery';
import { useTableVersion } from '@/data/local/tableVersions';
import {
  healthRawSample,
  performedSets,
  workoutSessions,
} from '@/data/local/schema';
import { resolveSetWeightReps } from '@/data/local/sets/setTypes';
import type { ExerciseOption } from '@/types/exercise';
import type { PerformedSet, WorkoutSessionDetails } from '@/types/workout';
import { useExerciseOptions } from './useExerciseOptions';
import {
  workoutRecordsBySet,
  type SetRecords,
} from '@/data/local/workouts/workoutRecordCounts';
import { loadWorkoutHeartRateAverages } from '@/data/local/workouts/workoutHeartRate';

// Volume = weight × reps, resolved generically from the set type's fields.
export function performedSetVolume(set: PerformedSet): number {
  const { weight, reps } = resolveSetWeightReps(set);
  return (weight ?? 0) * reps;
}

export type WorkoutHistoryItem = WorkoutSessionDetails & {
  durationMinutes: number;
  exerciseCount: number;
  exerciseNames: string[];
  muscleGroupNames: string[];
  totalVolumeKg: number;
  recordCount: number;
  recordsBySet: SetRecords;
  averageHeartRate: number | null;
};

function buildWorkoutHistoryItem(
  session: WorkoutSessionDetails,
  exerciseById: Map<string, ExerciseOption>,
  recordsBySet: SetRecords,
  averageHeartRate: number | null,
): WorkoutHistoryItem {
  const exerciseIds = [
    ...new Set(
      [...session.sets]
        .sort((a, b) => a.exercisePosition - b.exercisePosition)
        .map(set => set.exerciseId),
    ),
  ];
  const exerciseNames = exerciseIds.map(
    id => exerciseById.get(id)?.name ?? 'Unknown exercise',
  );
  const muscleGroupNames = [
    ...new Set(
      exerciseIds.flatMap(id => exerciseById.get(id)?.muscleGroupNames ?? []),
    ),
  ];

  return {
    ...session,
    recordsBySet,
    recordCount: [...recordsBySet.values()].reduce(
      (sum, count) => sum + count.length,
      0,
    ),
    averageHeartRate,
    durationMinutes: Math.max(
      1,
      Math.round(
        ((session.endedAt ?? session.startedAt) - session.startedAt) / 60_000,
      ),
    ),
    exerciseCount: exerciseIds.length,
    exerciseNames,
    muscleGroupNames,
    totalVolumeKg: session.sets.reduce(
      (total, set) => total + performedSetVolume(set),
      0,
    ),
  };
}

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

function loadCompletedHistory(
  exerciseOptions: ExerciseOption[],
): WorkoutHistoryItem[] {
  const exerciseById = buildExerciseMap(exerciseOptions);
  const sessions = listWorkoutSessions()
    .filter(session => session.endedAt !== null)
    .map(session => getWorkoutSession(session.id))
    .filter((session): session is WorkoutSessionDetails => session !== null);
  const recordCounts = workoutRecordsBySet(
    sessions.map(session => ({
      ...session,
      sets: session.sets.map(set => {
        const { weight, reps } = resolveSetWeightReps(set);
        return {
          exerciseId: set.exerciseId,
          id: set.id,
          weightKg: weight,
          reps,
        };
      }),
    })),
  );
  return sessions.map(session =>
    buildWorkoutHistoryItem(
      session,
      exerciseById,
      recordCounts.get(session.id) ?? new Map(),
      null,
    ),
  );
}

const readHistory = sharedQuery<WorkoutHistoryItem[]>();
const readHeartRates =
  sharedQuery<ReturnType<typeof loadWorkoutHeartRateAverages>>();

export function useWorkoutHistory(): UseWorkoutHistoryResult {
  const exerciseOptions = useExerciseOptions();
  const version = useTableVersion(workoutSessions, performedSets);
  const history = readHistory([version, exerciseOptions], () =>
    loadCompletedHistory(exerciseOptions),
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

/** Loads a completed workout with the same records and health summary as History. */
export function useWorkoutSession(
  workoutId: string,
): WorkoutHistoryItem | null {
  const { workouts } = useWorkoutHistory();
  return workouts.find(workout => workout.id === workoutId) ?? null;
}
