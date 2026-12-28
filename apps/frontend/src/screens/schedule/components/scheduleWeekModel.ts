// Pure presentation model for the active-schedule week overview. No DB access —
// `useScheduleWeek` wires the data and calls into here. Day boundaries follow
// the same local-midnight day index used everywhere else (see
// scheduleResolution); nothing here touches UTC clock time.

import type { WorkoutMuscleVolumeEntry } from '@/components/workout/WorkoutMuscleAvatar';
import type { WorkoutTemplateColor } from '@/data/local/enums';
import type { IconName } from '@pumped/ui/icons/ClayIcon';
import type { Schedule } from '@/types/schedule';
import type {
  WorkoutTemplate,
  WorkoutSession,
  PerformedSet,
} from '@/types/workout';
import {
  localDayIndex,
  startOfWeek,
  templateIdsForDay,
  weekdayMon0,
} from '@/data/local/schedules/scheduleResolution';

const DAYS_PER_WEEK = 7;

// A workout placed on a schedule day, reduced to just its visual identity.
export type ScheduledTemplate = {
  id: string;
  name: string;
  color: WorkoutTemplateColor;
  icon: IconName | null;
  picture: string | null;
  workoutTemplateId?: string | null;
  volume?: WorkoutMuscleVolumeEntry[];
};

// Mutually exclusive per-day states for the week strip. Precedence (highest
// first): done > skipped > rest > missed > planned — a matching workout always
// wins, and an explicit skip outranks the week simply having moved on.
export type WeekDayStatus = 'rest' | 'planned' | 'done' | 'skipped' | 'missed';

export type WeekDay = {
  dayIndex: number;
  weekday: number; // Monday = 0 … Sunday = 6
  isToday: boolean;
  isPast: boolean;
  status: WeekDayStatus;
  templates: ScheduledTemplate[];
  completed: ScheduledTemplate[];
};

export type TomorrowPlan = {
  isRest: boolean;
  templates: ScheduledTemplate[];
};

export type ScheduleWeek = {
  days: WeekDay[];
  tomorrow: TomorrowPlan;
};

export function weekCounts(days: WeekDay[]) {
  return {
    planned: days.filter(day => day.templates.length > 0).length,
    done: days.filter(day => day.completed.length > 0).length,
  };
}

// Embedded periodization templates have no library foreign key. Their
// sessions retain the snapshotted name, whereas library IDs survive renames.
export function matchesPlannedWorkout(
  workout: { workoutTemplateId?: string | null; name: string },
  template: Pick<ScheduledTemplate, 'id' | 'name'>,
  embedded: boolean,
) {
  return embedded
    ? workout.workoutTemplateId === null && workout.name === template.name
    : workout.workoutTemplateId === template.id;
}

type CompletedByDay = Map<number, ScheduledTemplate[]>;

export function completedByDay(
  workouts: (Pick<
    WorkoutSession,
    | 'id'
    | 'workoutTemplateId'
    | 'startedAt'
    | 'name'
    | 'color'
    | 'icon'
    | 'picture'
  > & { sets?: Pick<PerformedSet, 'exerciseId'>[] })[],
  today: number,
) {
  const result: CompletedByDay = new Map();
  const monday = startOfWeek(today);
  for (const workout of workouts) {
    const day = localDayIndex(workout.startedAt);
    if (day < monday || day >= monday + DAYS_PER_WEEK) continue;
    const entries = result.get(day) ?? [];
    entries.push({
      ...toScheduledTemplate({
        ...workout,
        color: workout.color ?? 'TERRACOTTA',
      }),
      workoutTemplateId: workout.workoutTemplateId,
      volume: workout.sets?.map(set => ({
        exerciseId: set.exerciseId,
        sets: 1,
      })),
    });
    result.set(day, entries);
  }
  return result;
}

export function visibleWorkouts(day: WeekDay) {
  return day.status === 'done'
    ? day.completed
    : [...day.templates, ...day.completed];
}

function toScheduledTemplate(
  template: ScheduledTemplate & { exercises?: WorkoutTemplate['exercises'] },
): ScheduledTemplate {
  return {
    id: template.id,
    name: template.name,
    color: template.color,
    icon: template.icon,
    picture: template.picture,
    volume: template.exercises?.map(exercise => ({
      exerciseId: exercise.exerciseId,
      sets: exercise.sets.length,
    })),
  };
}

function buildPlanWeek(
  todayIndex: number,
  completed: CompletedByDay,
  skippedDayIndexes: number[],
  templatesForDay: (dayIndex: number) => ScheduledTemplate[],
  embedded = false,
): ScheduleWeek {
  const skipped = new Set(skippedDayIndexes);
  const weekStart = startOfWeek(todayIndex);
  const days = Array.from({ length: DAYS_PER_WEEK }, (_, offset): WeekDay => {
    const dayIndex = weekStart + offset;
    const dayTemplates = templatesForDay(dayIndex);
    const logged = completed.get(dayIndex) ?? [];
    const planned = dayTemplates[0];
    const matched = planned
      ? logged.find(workout =>
          matchesPlannedWorkout(workout, planned, embedded),
        )
      : undefined;
    return {
      dayIndex,
      weekday: weekdayMon0(dayIndex),
      isToday: dayIndex === todayIndex,
      isPast: dayIndex < todayIndex,
      status: dayStatus(
        dayTemplates,
        // Historical days show what was actually trained. Today the plan
        // remains actionable alongside any extra sessions.
        dayIndex === todayIndex && planned ? !!matched : logged.length > 0,
        skipped.has(dayIndex),
        dayIndex < todayIndex,
      ),
      templates: dayTemplates,
      completed: matched
        ? [matched, ...logged.filter(item => item !== matched)]
        : logged,
    };
  });

  const tomorrowTemplates = templatesForDay(todayIndex + 1);
  return {
    days,
    tomorrow: {
      isRest: tomorrowTemplates.length === 0,
      templates: tomorrowTemplates,
    },
  };
}

export function buildEmbeddedPlanWeek(
  templatesForDay: (dayIndex: number) => WorkoutTemplate[],
  todayIndex: number,
  completed: CompletedByDay,
  skippedDayIndexes: number[],
): ScheduleWeek {
  return buildPlanWeek(
    todayIndex,
    completed,
    skippedDayIndexes,
    dayIndex => templatesForDay(dayIndex).map(toScheduledTemplate),
    true,
  );
}

function resolveTemplates(
  ids: string[],
  templatesById: Map<string, WorkoutTemplate>,
): ScheduledTemplate[] {
  return ids
    .map(id => templatesById.get(id))
    .filter((template): template is WorkoutTemplate => template != null)
    .map(toScheduledTemplate);
}

function dayStatus(
  templates: ScheduledTemplate[],
  isDone: boolean,
  isSkipped: boolean,
  isPast: boolean,
): WeekDayStatus {
  if (isDone) {
    return 'done';
  }
  if (isSkipped) {
    return 'skipped';
  }
  if (templates.length === 0) {
    return 'rest';
  }
  // A planned day the week has already moved past never happened, whether or
  // not the user ever pressed skip. Leaving it as "planned" would show
  // yesterday as still ahead of you.
  return isPast ? 'missed' : 'planned';
}

// Builds the Monday–Sunday overview for the local week containing `todayIndex`,
// plus a lookahead at tomorrow. `schedule` is the active schedule, or null.
export function buildScheduleWeek(
  schedule: Schedule | null,
  templates: WorkoutTemplate[],
  todayIndex: number,
  completed: CompletedByDay,
  skippedDayIndexes: number[],
): ScheduleWeek {
  const templatesById = new Map(
    templates.map(template => [template.id, template]),
  );
  const templatesForDay = (dayIndex: number): ScheduledTemplate[] =>
    schedule
      ? resolveTemplates(templateIdsForDay(schedule, dayIndex), templatesById)
      : [];

  return buildPlanWeek(
    todayIndex,
    completed,
    skippedDayIndexes,
    templatesForDay,
  );
}
