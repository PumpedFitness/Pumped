import { periodBounds } from '@/screens/history/components/historyPeriod';

it('keeps the full leap month visible when selecting a day', () => {
  expect(
    periodBounds({ anchor: new Date(2024, 1, 29), months: 1, day: 29 }),
  ).toEqual({
    start: new Date(2024, 1, 1),
    end: new Date(2024, 2, 1),
  });
});

it.each([
  [3, 9],
  [6, 6],
  [12, 0],
])('aligns %i months to calendar boundaries', (months, first) => {
  expect(periodBounds({ anchor: new Date(2026, 11, 31), months })).toEqual({
    start: new Date(2026, first, 1),
    end: new Date(2027, 0, 1),
  });
});
