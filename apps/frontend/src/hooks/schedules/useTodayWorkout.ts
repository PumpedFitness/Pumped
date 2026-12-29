import { useCallback, useMemo } from 'react';
import { useTableQuery } from '@/data/local/tableVersions';

import {
  listSkippedDayIndexes,
  skipDay,
  unskipDay,
} from '@/data/local/schedules/skippedDays';
import { skippedDays, workoutSessions } from '@/data/local/schema';
import { completedInRange } from '@/data/local/workouts/sessions';
import {
  localDayStart,
  localDayIndex,
} from '@/domain/schedules/scheduleResolution';
import { useWorkoutTemplates } from '@/hooks/workouts/useWorkoutTemplates';
import { matchesPlannedWorkout } from '@/domain/schedules/scheduleWeekModel';
import { useSchedules } from './useSchedules';
import { usePeriodizations } from './usePeriodizations';
import { periodizationWorkoutsForDay } from '@/domain/schedules/periodizationResolution';
import type { TodayWorkout } from '@/domain/schedules/todayWorkout';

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
    if (!activeSchedule && !activePeriodization) {
      return { kind: 'no-schedule' };
    }

    const periodizationTemplate = activePeriodization
      ? periodizationWorkoutsForDay(activePeriodization, todayIndex)[0]
          ?.template
      : null;
    const scheduledTemplate = templates.find(
      template => template.id === todayTemplateIds[0],
    );
    const template = periodizationTemplate ?? scheduledTemplate;
    if (!template) {
      return { kind: 'rest' };
    }

    const doneToday = workouts.find(
      workout =>
        localDayIndex(workout.startedAt) === todayIndex &&
        matchesPlannedWorkout(workout, template, !!periodizationTemplate),
    );
    if (doneToday) {
      return { kind: 'done', workout: doneToday };
    }

    const workoutName = template.name;
    const source = periodizationTemplate ? 'periodization' : 'schedule';

    if (skippedDayIndexes.includes(todayIndex)) {
      return { kind: 'skipped', template, workoutName, source };
    }

    return { kind: 'pending', template, workoutName, source };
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
