import { civilDateFromLocal, localOffsetSeconds } from './civilDate';
import type {
  SleepSessionInput,
  SleepStageInterval,
  SleepStage,
} from './algorithms/sleep';
import type { MetricSeriesInput } from './stats/series';

function previewNight(morning: Date, variation: number): SleepSessionInput {
  const endTs = morning.getTime() / 1000;
  const stages: SleepStageInterval[] = [];
  let cursor = endTs;
  let minutesAwake = 0;
  function add(kind: SleepStage, minutes: number) {
    const startTs = cursor - minutes * 60;
    stages.unshift({ kind, startTs, endTs: cursor });
    cursor = startTs;
    if (kind === 'awake') minutesAwake += minutes;
  }
  for (let cycle = 4; cycle >= 0; cycle--) {
    add('rem', 29 - 4 * (4 - cycle));
    add('core', 24 + Math.round(variation * 3));
    add('deep', 26 - 5 * cycle + Math.round(variation * 2));
    add('core', 30 + Math.round(variation * 2));
    add('awake', cycle === 0 ? 9 : 3);
  }
  const minutesInSleepPeriod = (endTs - cursor) / 60;
  return {
    startTs: cursor,
    endTs,
    tzOffsetSeconds: localOffsetSeconds(morning),
    minutesAsleep: minutesInSleepPeriod - minutesAwake,
    minutesInSleepPeriod,
    minutesAwake,
    minutesToFallAsleep: 9,
    isMain: true,
    stages,
  };
}

// Keep synthetic inputs out of the raw store. Extra nights cover the baseline
// before the 90-day chart begins.
export function previewHealthInput(today: Date): MetricSeriesInput {
  const samples = Array.from({ length: 120 }, (_, i) => {
    const offset = i - 119;
    const morning = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + offset,
      7,
      10,
    );
    const variation =
      0.7 * Math.cos(offset * 0.52) +
      0.4 * Math.sin(offset * 2.7) +
      0.22 * Math.sin(offset * 0.16);
    return { date: civilDateFromLocal(morning), variation, morning, i };
  });
  return {
    hrvAverage: samples.map(({ date, variation, i }) => ({
      date,
      value: 61 + variation * 12 + 4 * Math.sin(i * 1.7),
    })),
    hrvDeepSleep: [],
    restingHeartRate: samples.map(({ date, variation, i }) => ({
      date,
      value: Math.round(56 - variation * 4 + 2 * Math.cos(i * 1.3)),
    })),
    respiratoryRate: samples.map(({ date, variation, i }) => ({
      date,
      value: 14.8 - variation * 0.5 + 0.4 * Math.sin(i),
    })),
    skinTemperature: samples.map(({ date, variation, i }) => ({
      date,
      value: 33.6 - variation * 0.2 + 0.22 * Math.cos(i),
    })),
    sleepSessions: samples.map(({ morning, variation }) =>
      previewNight(morning, variation),
    ),
  };
}
