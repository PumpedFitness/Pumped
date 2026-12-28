export type MetricPoint = { time: string; value: number };

// Each logged observation gets one horizontal slot, including same-day entries.
export function metricPlot(
  data: readonly MetricPoint[],
  language: string,
  unit: string,
) {
  const points = data.filter(point => Number.isFinite(point.value));
  if (points.length < 2) return null;

  let min = Infinity;
  let max = -Infinity;
  for (const { value } of points) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }

  const last = points.length - 1;
  const path = points
    .map(({ value }, index) => {
      const x = 2 + (296 * index) / last;
      const y = min === max ? 50 : 84 - (68 * (value - min)) / (max - min);
      return `${index ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');

  const dates = new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const labels = [points[0].time, points[last].time].map(time =>
    dates.format(new Date(time + 'T00:00:00Z')),
  );
  const numbers = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const ticks =
    min === max
      ? [{ y: 50, value: min }]
      : [
          { y: 16, value: max },
          { y: 84, value: min },
        ];
  return {
    path,
    labels,
    ticks: ticks.map(({ y, value }) => ({
      y,
      label: [numbers.format(value), unit].filter(Boolean).join(' '),
    })),
  };
}
