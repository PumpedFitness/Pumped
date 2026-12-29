import { weekCounts } from '@/domain/schedules/scheduleWeekModel';
import { createContext, useContext, useMemo } from 'react';
import { useTodayWorkout } from '@/hooks/schedules/useTodayWorkout';
import { useDashboardHistory } from '@/hooks/workouts/useWorkoutHistory';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useSchedules } from '@/hooks/schedules/useSchedules';
import { useScheduleWeek } from '@/hooks/schedules/useScheduleWeek';
import { usePeriodizations } from '@/hooks/schedules/usePeriodizations';
import { useTrendsData } from '@/hooks/analytics/useTrendsData';
import {
  buildNextSession,
  weeklyTonnage,
  trainingAdherence,
  weeklyMuscleVolume,
  trendSummary,
  type AdherenceDay,
  type NextSession,
  type WeekProgress,
  type MuscleVolumeRow,
} from '@/domain/analytics/dashboard';
export type HomeWidgetData = {
  nextSession: NextSession | null;
  scheduleName: string | null;
  weekProgress: WeekProgress | null;
  focusLiftName: string | null;
  tonnageBars: number[];
  tonnageTonnes: number;
  e1rmValue: number | null;
  e1rmDelta: number | null;
  e1rmSpark: number[];
  adherence: AdherenceDay[];
  adherencePercent: number;
  bodyweightValue: number | null;
  bodyweightDeltaPerWeek: number | null;
  bodyweightSpark: number[];
  muscleVolume: MuscleVolumeRow[];
  weightUnitLabel: string;
};

export const HomeWidgetDataContext = createContext<HomeWidgetData | null>(null);

export function useHomeWidgetData(): HomeWidgetData {
  const data = useContext(HomeWidgetDataContext);
  if (!data) throw new Error('Widgets require HomeWidgetDataContext');
  return data;
}

export function useHomeWidgetSnapshot(): HomeWidgetData {
  const { today } = useTodayWorkout();

  const { profile } = useUserProfile();
  const { activeSchedule, today: day } = useSchedules();
  const workouts = useDashboardHistory(
    day,
    (today.kind === 'pending' || today.kind === 'skipped') &&
      today.source === 'schedule'
      ? today.template.id
      : undefined,
  );
  const { activePeriodization } = usePeriodizations();
  const week = useScheduleWeek();
  const trends = useTrendsData();

  const nextSession = useMemo(
    () => buildNextSession(today, workouts),
    [today, workouts],
  );

  const weekProgress = useMemo<WeekProgress | null>(() => {
    if (!week.hasActiveSchedule) return null;
    const { done, planned: total } = weekCounts(week.days);
    return {
      done,
      total,
      percent: total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0,
    };
  }, [week]);

  const tonnage = useMemo(
    () => weeklyTonnage(workouts, Date.now()),
    [workouts],
  );
  const strength = useMemo(
    () => trendSummary(trends.strengthPoints),
    [trends.strengthPoints],
  );
  const bodyweight = useMemo(
    () => trendSummary(trends.bodyweightPoints, true),
    [trends.bodyweightPoints],
  );
  const adherence = useMemo(
    () =>
      trainingAdherence(
        workouts,
        activeSchedule,
        activePeriodization,
        Date.now(),
      ),
    [workouts, activeSchedule, activePeriodization],
  );
  const muscleVolume = useMemo(
    () => weeklyMuscleVolume(workouts, Date.now()),
    [workouts],
  );
  return {
    nextSession,
    scheduleName: week.scheduleName,
    weekProgress,
    focusLiftName: trends.focusExerciseName,
    tonnageBars: tonnage.bars,
    tonnageTonnes: tonnage.tonnes,
    e1rmValue: strength.value,
    e1rmDelta: strength.delta,
    e1rmSpark: strength.spark,
    adherence: adherence.days,
    adherencePercent: adherence.percent,
    bodyweightValue: bodyweight.value,
    bodyweightDeltaPerWeek: bodyweight.delta,
    bodyweightSpark: bodyweight.spark,
    muscleVolume,
    weightUnitLabel: profile.weightUnit,
  };
}
