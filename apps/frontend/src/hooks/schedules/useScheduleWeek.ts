import { sessionTables } from '@/data/local/workouts/queryTables';
import { useMemo } from 'react';
import { useTableQuery } from '@/data/local/tableVersions';

import type { Periodization } from '@/types/periodization';
import { listSkippedDayIndexes } from '@/data/local/schedules/skippedDays';
import {
  completedByDay,
  buildEmbeddedPlanWeek,
  buildScheduleWeek,
  type ScheduleWeek,
} from '@/domain/schedules/scheduleWeekModel';
import { useSchedules } from './useSchedules';
import { useWorkoutTemplates } from '@/hooks/workouts/useWorkoutTemplates';
import { skippedDays } from '@/data/local/schema';
import { weekCompletions } from '@/data/local/workouts/sessions';
import {
  localDayStart,
  startOfWeek,
} from '@/domain/schedules/scheduleResolution';
import { usePeriodizations } from './usePeriodizations';
import { periodizationWorkoutsForDay } from '@/domain/schedules/periodizationResolution';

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
  const monday = startOfWeek(today);
  const workouts = useTableQuery(
    sessionTables,
    () => weekCompletions(localDayStart(monday), localDayStart(monday + 7)),
    [monday],
  );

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
