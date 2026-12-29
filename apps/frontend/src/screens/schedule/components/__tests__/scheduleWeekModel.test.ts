import {
  buildEmbeddedPlanWeek,
  buildScheduleWeek,
  matchesPlannedWorkout,
  completedByDay,
  visibleWorkouts,
  weekCounts,
} from '@/domain/schedules/scheduleWeekModel';
import { localDayIndex } from '@/domain/schedules/scheduleResolution';
import type { WorkoutTemplate } from '@/types/workout';

const monday = localDayIndex(new Date(2026, 11, 14).getTime());
const template: WorkoutTemplate = {
  id: 'plan',
  userId: 'local',
  name: 'Push',
  color: 'MOSS',
  picture: null,
  icon: null,
  createdAt: 0,
  updatedAt: 0,
  description: null,
  exercises: [],
  supersets: [],
};

test('a rest-day workout adds a training day without changing the rotation or planned count', () => {
  const logged = [15, 17, 19, 19].map((date, index) => ({
    id: String(index),
    name: 'Pull',
    workoutTemplateId: null,
    startedAt: new Date(2026, 11, date, 0, 15).getTime(),
    picture: null,
    icon: null,
    color: null,
  }));
  const week = buildScheduleWeek(
    {
      id: 's',
      name: 'Rotation',
      userId: 'local',
      recurrenceType: 'WEEKLY',
      periodLength: 2,
      anchorDay: monday - 7,
      isActive: true,
      createdAt: 0,
      updatedAt: 0,
      slots: [0, 7, 8, 10, 11].map(dayOffset => ({
        id: String(dayOffset),
        dayOffset,
        position: 0,
        workoutTemplateId: template.id,
      })),
    },
    [template],
    monday + 6,
    completedByDay(logged, monday + 6),
    [monday, monday + 1],
  );
  expect(weekCounts(week.days)).toEqual({ done: 3, planned: 4 });
  expect(week.days.map(day => day.status)).toEqual([
    'skipped',
    'done',
    'rest',
    'done',
    'missed',
    'done',
    'rest',
  ]);
  expect(visibleWorkouts(week.days[1])[0].name).toBe('Pull');
  expect(visibleWorkouts(week.days[5])).toHaveLength(2);
  expect(week.tomorrow.templates[0].name).toBe('Push');
});

test('an extra session leaves the planned workout available and counts one training day', () => {
  const extra = {
    ...template,
    id: 'extra',
    name: 'Workout',
    workoutTemplateId: null,
  };
  const day = (sessions: (typeof extra)[]) =>
    buildEmbeddedPlanWeek(
      () => [template],
      monday,
      new Map([[monday, sessions]]),
      [],
    ).days[0];
  const pending = day([extra]);
  expect(pending.status).toBe('planned');
  expect(visibleWorkouts(pending).map(item => item.name)).toEqual([
    'Push',
    'Workout',
  ]);
  const done = day([extra, { ...extra, id: 'trained', name: 'Push' }]);
  expect(done.status).toBe('done');
  expect(visibleWorkouts(done).map(item => item.name)).toEqual([
    'Push',
    'Workout',
  ]);
  expect(weekCounts([done])).toEqual({ done: 1, planned: 1 });
});

test('library workouts match by template id even after a rename', () => {
  expect(
    matchesPlannedWorkout(
      { workoutTemplateId: null, name: template.name },
      template,
      false,
    ),
  ).toBe(false);
  expect(
    matchesPlannedWorkout(
      { workoutTemplateId: 'other', name: template.name },
      template,
      false,
    ),
  ).toBe(false);
  expect(
    matchesPlannedWorkout(
      { workoutTemplateId: template.id, name: 'Old name' },
      template,
      false,
    ),
  ).toBe(true);
});
