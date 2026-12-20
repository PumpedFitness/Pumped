import {
  buildScheduleWeek,
  completedByDay,
  visibleWorkouts,
  weekCounts,
} from '../scheduleWeekModel';
import { localDayIndex } from '@/data/local/schedules/scheduleResolution';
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
