import { useCallback, useMemo } from 'react';
import { useTableQuery } from '@/data/local/tableVersions';

import {
  listSkippedDayIndexes,
  skipDay,
  unskipDay,
} from '@/data/local/schedules/skippedDays';
import { skippedDays, workoutSessions } from '@/data/local/schema';
import { completedInRange } from '@/data/local/workouts/sessions';
import { localDayStart } from '@/domain/schedules/scheduleResolution';
import { useWorkoutTemplates } from '@/hooks/workouts/useWorkoutTemplates';
import { useSchedules } from './useSchedules';
import { usePeriodizations } from './usePeriodizations';
import {
  resolveTodayWorkout,
  type TodayWorkout,
} from '@/domain/schedules/todayWorkout';

type UseTodayWorkoutResult = {
  today: TodayWorkout;
  skip: () => void;
  unskip: () => void;
};

export function useTodayWorkout(): UseTodayWorkoutResult {
  const {
    today: todayIndex,
    todayTemplateIds,
    activeSchedule,
  } = useSchedules();
  const { templates } = useWorkoutTemplates();
  const { activePeriodization } = usePeriodizations();
  const workouts = useTableQuery(
    [workoutSessions],
    () =>
      completedInRange(
        localDayStart(todayIndex),
        localDayStart(todayIndex + 1),
      ),
    [todayIndex],
  );

  const skippedDayIndexes = useTableQuery([skippedDays], () =>
    listSkippedDayIndexes(),
  );

  const today = useMemo<TodayWorkout>(() => {
    return resolveTodayWorkout({
      activeSchedule: !!activeSchedule,
      activePeriodization,
      todayTemplateIds,
      workouts,
      todayIndex,
      templates,
      skippedDayIndexes,
    });
  }, [
    activeSchedule,
    activePeriodization,
    todayTemplateIds,
    workouts,
    todayIndex,
    templates,
    skippedDayIndexes,
  ]);

  const skip = useCallback(() => skipDay(todayIndex), [todayIndex]);
  const unskip = useCallback(() => unskipDay(todayIndex), [todayIndex]);

  return { today, skip, unskip };
}
