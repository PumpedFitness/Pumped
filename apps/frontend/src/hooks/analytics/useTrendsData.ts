import { mostLoggedExerciseId } from '@/data/local/workouts/exerciseHistory';
import { useTableQuery } from '@/data/local/tableVersions';
import { useMemo } from 'react';
import { asc } from 'drizzle-orm';
import { bodyWeightEntries } from '@/data/local/schema/bodyMetrics';
import { performedSets } from '@/data/local/schema';
import { useRepository } from '@/data/local/useRepository';
import { useExerciseAnalytics } from '@/hooks/exercises/useExerciseAnalytics';
import type {
  ExerciseChartPoint,
  ExerciseDerivedPr,
} from '@/domain/analytics/exerciseAnalytics';
import { useExerciseOptions } from '@/hooks/exercises/useExerciseOptions';

export type TrendsData = {
  /** Name of the exercise the strength/volume series is drawn from. */
  focusExerciseName: string | null;
  strengthPoints: ExerciseChartPoint[];
  volumePoints: ExerciseChartPoint[];
  bodyweightPoints: ExerciseChartPoint[];
  prs: ExerciseDerivedPr[];
};

const EMPTY_POINTS: ExerciseChartPoint[] = [];

function dateKey(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function useTrendsData(): TrendsData {
  const bodyWeightRepo = useRepository(bodyWeightEntries);
  const exerciseOptions = useExerciseOptions();

  const focusExerciseId = useTableQuery([performedSets], mostLoggedExerciseId);
  // useExerciseAnalytics needs a stable string; '' yields empty series.
  const analytics = useExerciseAnalytics(focusExerciseId ?? '');

  const focusExerciseName = useMemo(() => {
    if (!focusExerciseId) return null;
    return (
      exerciseOptions.find(option => option.id === focusExerciseId)?.name ??
      null
    );
  }, [focusExerciseId, exerciseOptions]);

  const bodyweightPoints = useMemo<ExerciseChartPoint[]>(() => {
    const entries = bodyWeightRepo.query({
      orderBy: asc(bodyWeightEntries.recordedAt),
    });
    return entries.map(entry => ({
      time: dateKey(entry.recordedAt),
      value: entry.value,
    }));
  }, [bodyWeightRepo]);

  return {
    focusExerciseName,
    strengthPoints: focusExerciseId
      ? analytics.chartData.estimated1Rm
      : EMPTY_POINTS,
    volumePoints: focusExerciseId ? analytics.chartData.volume : EMPTY_POINTS,
    bodyweightPoints,
    prs: focusExerciseId ? analytics.prs : [],
  };
}
