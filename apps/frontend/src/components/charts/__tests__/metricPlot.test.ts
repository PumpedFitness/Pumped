import { metricPlot } from '../metricPlot';

const time = '2026-01-01';
const series = (...values: number[]) => values.map(value => ({ time, value }));

it('centers a flat series and draws a single localized value tick', () => {
  const plot = metricPlot(series(70.5, 70.5), 'de', 'kg');
  expect(plot?.ticks).toEqual([{ y: 50, label: '70,5 kg' }]);
  expect(plot?.path).toBe('M2.00 50.00 L298.00 50.00');
});

it('preserves same-day samples and formats dates without a timezone shift', () => {
  const plot = metricPlot(
    [...series(-2, 0), { time: '2026-01-02', value: 2 }],
    'en-US',
    '',
  );
  expect(plot?.labels).toEqual(['Jan 1', 'Jan 2']);
  expect(plot?.path).toBe('M2.00 84.00 L150.00 50.00 L298.00 16.00');
});

it('requires two finite observations', () => {
  expect(metricPlot(series(NaN, 1, Infinity), 'en', '')).toBeNull();
});
