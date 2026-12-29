import { asc, eq } from 'drizzle-orm';
import { i18n } from '@/i18n';
import { db } from '@/data/local/database';
import { getTableVersion } from '@/data/local/tableVersions';
import { setTypeFields } from '@/data/local/schema';
import {
  builtInSetFieldLabelKey,
  builtInSetTypeLabelKey,
} from '@/data/local/builtins';

import { weightAndReps } from '@/domain/sets/fieldValues';

import type { SetTypeFieldDef } from '@/types/setType';
import type { PerformedSet } from '@/types/workout';

type SetTypeFieldRow = typeof setTypeFields.$inferSelect;

/** Display name for a set type — built-in labels resolve via i18n. */
export function resolveSetTypeName(id: string, storedName: string): string {
  const key = builtInSetTypeLabelKey(id);
  return key ? i18n.t(key) : storedName;
}

/** Display name for a set-type field — built-in labels resolve via i18n. */
function resolveSetFieldName(id: string, storedName: string): string {
  const key = builtInSetFieldLabelKey(id);
  return key ? i18n.t(key) : storedName;
}

function toFieldDef(row: SetTypeFieldRow): SetTypeFieldDef {
  return {
    id: row.id,
    setTypeId: row.setTypeId,
    name: resolveSetFieldName(row.id, row.name),
    dataType: row.dataType,
    unit: row.unit,
    position: row.position,
    config: row.config,
  };
}

// Field defs are read non-reactively on hot paths (completion checks fire once
// per done set on every workout mutation), so memoize them. The cache clears
// when the setTypeFields table changes or the UI language switches (built-in
// field labels resolve via i18n in toFieldDef).
const fieldDefCache = new Map<string, SetTypeFieldDef[]>();
let fieldDefCacheVersion = -1;
let fieldDefCacheLang = '';

/** Raw field defs for a set type (for validation/snapshot). Cached. */
export function getSetTypeFieldDefs(setTypeId: string): SetTypeFieldDef[] {
  const version = getTableVersion(setTypeFields);
  if (version !== fieldDefCacheVersion || i18n.language !== fieldDefCacheLang) {
    fieldDefCache.clear();
    fieldDefCacheVersion = version;
    fieldDefCacheLang = i18n.language;
  }
  const cached = fieldDefCache.get(setTypeId);
  if (cached) {
    return cached;
  }
  const defs = db
    .select()
    .from(setTypeFields)
    .where(eq(setTypeFields.setTypeId, setTypeId))
    .orderBy(asc(setTypeFields.position))
    .all()
    .map(toFieldDef);
  fieldDefCache.set(setTypeId, defs);
  return defs;
}

/** Resolve a set's weight + reps from its type fields (first `amount`-unit
 *  field × first plain-count number field) for volume/analytics. */
export function resolveSetWeightReps(
  set: Pick<PerformedSet, 'setType' | 'fieldValues'>,
): { weight: number | null; reps: number } {
  const fields = getSetTypeFieldDefs(set.setType);
  return weightAndReps(fields, set.fieldValues);
}

// Volume = weight × reps, resolved generically from the set type's fields.
export function performedSetVolume(set: PerformedSet): number {
  const { weight, reps } = resolveSetWeightReps(set);
  return (weight ?? 0) * reps;
}
