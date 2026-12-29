import { db } from '../database';
import { setTypes } from '../schema';
import { workoutDraft } from '../schema/workoutDraft';
import { watchTable } from '../tableVersions';

export function observeRestDefaults(
  update: (values: ReadonlyMap<string, number | null>) => void,
) {
  const refresh = () => {
    const rows = db
      .select({ id: setTypes.id, rest: setTypes.defaultRestSeconds })
      .from(setTypes)
      .all();
    update(new Map(rows.map(row => [row.id, row.rest])));
  };
  refresh();
  return watchTable(setTypes, refresh);
}

export function readDraft() {
  return db.select().from(workoutDraft).get()?.payload;
}

// Private checkpoint. No reactive readers, only startup recovery.
export function checkpointDraft(payload: string | null) {
  if (payload === null) {
    db.delete(workoutDraft).run();
    return;
  }
  db.insert(workoutDraft)
    .values({ slot: 1, payload })
    .onConflictDoUpdate({ target: workoutDraft.slot, set: { payload } })
    .run();
}
