import type { ExerciseOption } from '@/types/exercise';
import type { PerformedSet, WorkoutSessionDetails } from '@/types/workout';
import type { SetRecords } from './workoutRecordCounts';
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

export function buildWorkoutHistoryItem(
  session: WorkoutSessionDetails,
  exerciseById: Map<string, ExerciseOption>,
  recordsBySet: SetRecords,
  performedSetVolume: (set: PerformedSet) => number,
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
    averageHeartRate: null,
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
