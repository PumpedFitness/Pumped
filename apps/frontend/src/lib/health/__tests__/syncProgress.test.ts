import {
  syncHealthData,
  type SyncProgress,
} from '@/data/local/health/syncService';
import { MetricId } from '../ids';
import { createHealthConnectSource } from '../sources/healthConnect/healthConnectSource';

jest.mock('@/data/local/health/rawStore', () => ({
  newestSyncedAt: () => null,
  recentNights: () => [],
  recordSync: jest.fn(),
  writeMetricPages: (load: (write: () => void) => Promise<void>) =>
    load(jest.fn()),
}));
jest.mock('@/data/local/health/workoutWindows', () => ({
  recentWorkouts: () => [],
}));

test('initial sync counts supported steps and advances through empty windows and heart rate', async () => {
  const source = createHealthConnectSource({
    client: {
      getSdkStatus: () => Promise.resolve(3),
      initialize: () => Promise.resolve(true),
      getGrantedPermissions: () =>
        Promise.resolve([{ accessType: 'read', recordType: 'SleepSession' }]),
      requestPermission: () => Promise.resolve([]),
      readRecords: () => Promise.resolve({ records: [] }),
    },
    storage: { getString: () => null, setString: jest.fn() },
  });
  const updates: SyncProgress[] = [];
  const result = await syncHealthData({
    source,
    metrics: [MetricId.sleep, MetricId.steps],
    onProgress: update => updates.push(update),
  });
  expect(result.outcomes.map(outcome => outcome.status)).toEqual([
    'synced',
    'unsupported',
    'synced',
  ]);
  expect(updates[0]).toMatchObject({ fraction: 0, total: 3 });
  expect(updates[1].fraction).toBeCloseTo(1 / 42);
  expect(updates.map(update => update.fraction)).toEqual(
    updates.map(update => update.fraction).sort((a, b) => a - b),
  );
  expect(updates.some(update => update.phase === 'nights')).toBe(true);
  expect(updates[updates.length - 1]).toMatchObject({
    phase: 'workouts',
    fraction: 1,
  });
});
