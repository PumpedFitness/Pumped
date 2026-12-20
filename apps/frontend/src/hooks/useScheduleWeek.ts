import { useMemo } from 'react';
import { useTableQuery } from '@/data/local/tableVersions';
import { skippedDays } from '@/data/local/schema';
import type { Periodization } from '@/types/periodization';
import { listSkippedDayIndexes } from '@/data/local/schedules/skippedDays';
import {
  completedByDay,
  buildEmbeddedPlanWeek,
  buildScheduleWeek,
  type ScheduleWeek,
} from '@/screens/schedule/components/scheduleWeekModel';
import { useSchedules } from './useSchedules';
import { useWorkoutTemplates } from './useWorkoutTemplates';
import { useWorkoutHistory } from './useWorkoutHistory';
import { usePeriodizations } from './usePeriodizations';
import { periodizationWorkoutsForDay } from '@/data/local/periodizations/periodizationResolution';

type UseScheduleWeekResult = ScheduleWeek & {
  hasActiveSchedule: boolean;
  scheduleName: string | null;
  activeScheduleId?: string;
  activePeriodization: Periodization | null;
};

// The active schedule's current Monday–Sunday week, enriched with logged
// (done) and skipped days, plus a tomorrow lookahead. Powers the Plan overview.
export function useScheduleWeek(): UseScheduleWeekResult {
  const { activeSchedule, today } = useSchedules();
  const { activePeriodization } = usePeriodizations();
  const { templates } = useWorkoutTemplates();
  const { workouts } = useWorkoutHistory();

  const skippedDayIndexes = useTableQuery([skippedDays], () =>
    listSkippedDayIndexes(),
  );

  const completed = useMemo(
    () => completedByDay(workouts, today),
    [workouts, today],
  );

  const week = useMemo(
    () =>
      activePeriodization
        ? buildEmbeddedPlanWeek(
            dayIndex =>
              periodizationWorkoutsForDay(activePeriodization, dayIndex).map(
                workout => workout.template,
              ),
            today,
            completed,
            skippedDayIndexes,
          )
        : buildScheduleWeek(
            activeSchedule,
            templates,
            today,
            completed,
            skippedDayIndexes,
          ),
    [
      activePeriodization,
      activeSchedule,
      templates,
      today,
      completed,
      skippedDayIndexes,
    ],
  );

  return {
    ...week,
    activeScheduleId: activeSchedule?.id,
    activePeriodization,
    hasActiveSchedule: activeSchedule != null || activePeriodization != null,
    scheduleName: activePeriodization?.name ?? activeSchedule?.name ?? null,
  };
}
