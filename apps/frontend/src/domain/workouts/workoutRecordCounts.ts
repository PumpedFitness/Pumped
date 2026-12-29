export type RecordSet = {
  exerciseId: string;
  id: string;
  weightKg: number | null;
  reps: number;
};
export type RecordWorkout = {
  id: string;
  startedAt: number;
  endedAt: number | null;
  sets: RecordSet[];
};

export type RecordMetric =
  | 'topWeight'
  | 'maxReps'
  | 'volumeSet'
  | 'estimated1Rm';
export type SetRecords = ReadonlyMap<string, readonly RecordMetric[]>;

function metrics(set: RecordSet): [RecordMetric, number][] {
  const values: [RecordMetric, number][] = [];
  if (Number.isFinite(set.reps) && set.reps > 0)
    values.push(['maxReps', set.reps]);
  if (
    set.weightKg !== null &&
    Number.isFinite(set.weightKg) &&
    set.weightKg > 0 &&
    set.reps > 0 &&
    Number.isFinite(set.reps)
  ) {
    const round = (value: number) => Math.round(value * 10) / 10;
    values.push(
      ['topWeight', round(set.weightKg)],
      ['volumeSet', round(set.weightKg * set.reps)],
      ['estimated1Rm', round(set.weightKg * (1 + set.reps / 30))],
    );
  }
  return values;
}

/** Personal bests achieved at the time, one per exercise/metric per workout.
 * Matches the four metrics used by exercise analytics; ties are not new PRs. */
export function workoutRecordsBySet(
  workouts: RecordWorkout[],
): Map<string, SetRecords> {
  const completed = workouts
    .filter(workout => workout.endedAt !== null)
    .sort((a, b) => a.startedAt - b.startedAt || a.id.localeCompare(b.id));
  return orderedWorkoutRecords(completed);
}

/** Input must be completed sessions in ascending start time, then id order. */
export function orderedWorkoutRecords(completed: Iterable<RecordWorkout>) {
  const best = new Map<string, number>();
  const counts = new Map<string, SetRecords>();
  for (const workout of completed) {
    const improved = new Map<string, { id: string; metric: RecordMetric }>();
    for (const set of workout.sets) {
      for (const [metric, value] of metrics(set)) {
        const key = JSON.stringify([set.exerciseId, metric]);
        if (value <= (best.get(key) ?? 0)) continue;
        best.set(key, value);
        improved.set(key, { id: set.id, metric });
      }
    }
    // A later improvement moves just that metric to the winning set.
    const records = new Map<string, RecordMetric[]>();
    for (const { id, metric } of improved.values()) {
      records.set(id, [...(records.get(id) ?? []), metric]);
    }
    counts.set(workout.id, records);
  }
  return counts;
}
