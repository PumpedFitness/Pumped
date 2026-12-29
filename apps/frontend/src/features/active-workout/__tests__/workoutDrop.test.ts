import { workoutDrop, ROW_HEIGHT } from '@/features/active-workout/workoutDrop';

it('distinguishes dropping on a row from dropping in a gap', () => {
  expect(workoutDrop(0, 0, 3)).toBeNull();
  expect(workoutDrop(0, ROW_HEIGHT, 3)).toMatchObject({
    kind: 'combine',
    to: 1,
  });
  expect(workoutDrop(0, ROW_HEIGHT * 1.5, 3)).toMatchObject({
    kind: 'move',
    to: 1,
  });
  expect(workoutDrop(2, -ROW_HEIGHT * 2.5, 3)).toMatchObject({
    kind: 'move',
    to: 0,
  });
});
