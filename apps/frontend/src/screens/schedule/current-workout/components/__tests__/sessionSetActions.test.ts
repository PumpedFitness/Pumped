import { logSessionSet } from '../sessionSetActions';

describe('logSessionSet', () => {
  it.each([
    { isDone: false, accepted: true, restSeconds: 90, startsRest: true },
    { isDone: true, accepted: true, restSeconds: 90, startsRest: false },
    { isDone: false, accepted: false, restSeconds: 90, startsRest: false },
    { isDone: false, accepted: true, restSeconds: 0, startsRest: false },
    { isDone: false, accepted: true, restSeconds: null, startsRest: false },
  ])(
    'starts rest only for a newly completed set %j',
    ({ isDone, accepted, restSeconds, startsRest }) => {
      const set = { id: 'target', isDone, restSeconds };
      const toggle = jest.fn(() => accepted);
      const rest = jest.fn();
      const exercise = {
        id: 'exercise',
        sets: [{ ...set, id: 'other', restSeconds: 10 }, set],
      };
      expect(logSessionSet(exercise, set.id, toggle, rest)).toBe(accepted);
      expect(toggle).toHaveBeenCalledWith(exercise.id, set.id);
      if (startsRest) expect(rest).toHaveBeenCalledWith(restSeconds, set.id);
      else expect(rest).not.toHaveBeenCalled();
    },
  );
});
