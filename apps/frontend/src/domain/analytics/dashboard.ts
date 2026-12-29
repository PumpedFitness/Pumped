import type { Periodization } from '@/types/periodization';
import type { Schedule } from '@/types/schedule';
import type { TodayWorkout } from '@/domain/schedules/todayWorkout';
import type { WorkoutSessionDetails } from '@/types/workout';
import {
  localDayIndex,
  templateIdsForDay,
} from '@/domain/schedules/scheduleResolution';
import { periodizationWorkoutsForDay } from '@/domain/schedules/periodizationResolution';

const WEEK_MS = 7 * 86_400_000;

export type NextSession = {
  templateId: string | null;
  name: string;
  focus: string | null;
  exerciseCount: number;
  setCount: number;
  estimatedMinutes: number;
  targetTonnage: number;
};

export type AdherenceDay = 'done' | 'missed' | 'rest' | 'future';

export type WeekProgress = { done: number; total: number; percent: number };

export type MuscleVolumeRow = { name: string; sets: number; fill: number };

// Roughly 2.6 minutes per working set — used only for the hero "~N min" estimate.
const MINUTES_PER_SET = 2.6;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

type HistoryItem = Pick<
  WorkoutSessionDetails,
  'startedAt' | 'workoutTemplateId' | 'sets'
> & { totalVolumeKg: number; muscleGroupNames: string[] };

export function buildNextSession(
  today: TodayWorkout,
  workouts: HistoryItem[],
): NextSession | null {
  if (today.kind !== 'pending' && today.kind !== 'skipped') return null;
  const { template, workoutName } = today;
  const templateId = today.source === 'schedule' ? template.id : null;

  const setCount = template.exercises.reduce(
    (total, exercise) => total + exercise.sets.length,
    0,
  );

  // Target tonnage = what this workout actually moved recently (avg of the
  // last 3 logged sessions of the same template), not a made-up heuristic.
  const pastVolumes = workouts
    .filter(workout => templateId && workout.workoutTemplateId === templateId)
    .slice(0, 3)
    .map(workout => workout.totalVolumeKg);
  const targetTonnage =
    pastVolumes.length > 0
      ? round1(
          pastVolumes.reduce((total, volume) => total + volume, 0) /
            pastVolumes.length /
            1000,
        )
      : 0;

  return {
    templateId,
    name: template.name || workoutName,
    focus: template.description,
    exerciseCount: template.exercises.length,
    setCount,
    estimatedMinutes: Math.max(1, Math.round(setCount * MINUTES_PER_SET)),
    targetTonnage,
  };
}

export function weeklyTonnage(workouts: HistoryItem[], now: number) {
  const buckets: number[] = new Array<number>(7).fill(0);
  for (const workout of workouts) {
    const weeksAgo = Math.floor((now - workout.startedAt) / WEEK_MS);
    if (weeksAgo >= 0 && weeksAgo < 7) {
      buckets[6 - weeksAgo] += workout.totalVolumeKg / 1000;
    }
  }
  const max = Math.max(...buckets, 1);
  return {
    bars: buckets.map(value => value / max),
    tonnes: round1(buckets[6]),
  };
}
export function trainingAdherence(
  workouts: HistoryItem[],
  activeSchedule: Schedule | null | undefined,
  activePeriodization: Periodization | null | undefined,
  now: number,
) {
  const todayIndex = localDayIndex(now);
  const doneIndexes = new Set(
    workouts.map(workout => localDayIndex(workout.startedAt)),
  );
  const days: AdherenceDay[] = [];
  let done = 0;
  let missed = 0;
  // 28 days ending today. A day only counts as "missed" if the active
  // schedule actually planned a workout there — rest days are rest days.
  for (let i = 27; i >= 0; i -= 1) {
    const dayIndex = todayIndex - i;
    const scheduled = activePeriodization
      ? periodizationWorkoutsForDay(activePeriodization, dayIndex).length > 0
      : activeSchedule
      ? templateIdsForDay(activeSchedule, dayIndex).length > 0
      : false;
    if (doneIndexes.has(dayIndex)) {
      days.push('done');
      done += 1;
    } else if (scheduled && dayIndex < todayIndex) {
      days.push('missed');
      missed += 1;
    } else if (scheduled) {
      days.push('future');
    } else {
      days.push('rest');
    }
  }
  const tracked = done + missed;
  const percent = tracked > 0 ? Math.round((done / tracked) * 100) : 0;
  return { days, percent };
}
export function weeklyMuscleVolume(
  workouts: HistoryItem[],
  now: number,
): MuscleVolumeRow[] {
  const counts = new Map<string, number>();
  for (const workout of workouts) {
    if (now - workout.startedAt > WEEK_MS) continue;
    const muscles = workout.muscleGroupNames;
    const perMuscle = workout.sets.length / Math.max(1, muscles.length);
    for (const name of muscles) {
      counts.set(name, (counts.get(name) ?? 0) + perMuscle);
    }
  }
  const rows = [...counts.entries()]
    .map(([name, sets]) => ({ name, sets: Math.round(sets) }))
    .sort((a, b) => b.sets - a.sets)
    .slice(0, 5);
  const max = Math.max(...rows.map(row => row.sets), 1);
  return rows.map(row => ({ ...row, fill: row.sets / max }));
}
export function trendSummary(
  points: readonly { value: number }[],
  perInterval = false,
) {
  const spark = points.slice(-8).map(point => point.value);
  const value = spark[spark.length - 1] ?? null;
  const span = perInterval ? spark.length - 1 : 1;
  return {
    spark,
    value,
    delta:
      value == null || span <= 0 ? null : round1((value - spark[0]) / span),
  };
}
