import { sharedQuery } from '../sharedQuery';

test('readers share one result until a table or input changes', () => {
  const query = sharedQuery<number[]>();
  const load = jest.fn(() => [1]);
  const options = ['press'];
  const first = query([0, options], load);
  for (let i = 0; i < 10; i++) {
    expect(query([0, options], load)).toBe(first);
  }
  expect(load).toHaveBeenCalledTimes(1);
  expect(query([1, options], load)).not.toBe(first);
  query([1, [...options]], load);
  expect(load).toHaveBeenCalledTimes(3);
});
