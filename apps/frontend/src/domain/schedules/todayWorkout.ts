import { matchesPlannedWorkout } from '@/domain/schedules/scheduleWeekModel';
import { periodizationWorkoutsForDay } from '@/domain/schedules/periodizationResolution';
import { localDayIndex } from './scheduleResolution';
import type { Periodization } from '@/types/periodization';
import type { WorkoutTemplate } from '@/types/workout';
// The mutually exclusive states today's header can be in. Precedence (highest
// first): done > skipped > pending — finishing the planned workout wins over a
// stale skip flag for the same day.
export type TodayWorkout =
  | { kind: 'no-schedule' }
  | { kind: 'rest' }
  | {
      kind: 'pending';
      template: WorkoutTemplate;
      workoutName: string;
      source: 'schedule' | 'periodization';
    }
  | { kind: 'done'; workout: { id: string; name: string } }
  | {
      kind: 'skipped';
      template: WorkoutTemplate;
      workoutName: string;
      source: 'schedule' | 'periodization';
    };

export function resolveTodayWorkout({
  activeSchedule,
  activePeriodization,
  todayTemplateIds,
  workouts,
  todayIndex,
  templates,
  skippedDayIndexes,
}: {
  activeSchedule: boolean;
  activePeriodization: Periodization | null;
  todayTemplateIds: string[];
  workouts: {
    id: string;
    name: string;
    startedAt: number;
    workoutTemplateId?: string | null;
  }[];
  todayIndex: number;
  templates: WorkoutTemplate[];
  skippedDayIndexes: number[];
}): TodayWorkout {
  if (!activeSchedule && !activePeriodization) {
    return { kind: 'no-schedule' };
  }

  const periodizationTemplate = activePeriodization
    ? periodizationWorkoutsForDay(activePeriodization, todayIndex)[0]?.template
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
}
