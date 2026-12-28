import { asc } from 'drizzle-orm';
import { db } from '@/data/local/database';
import { setTypeFields } from '@/data/local/schema';
import type { SetTypeFieldDef } from '@/types/setType';

export function loadSetFields(): SetTypeFieldDef[] {
  return db
    .select()
    .from(setTypeFields)
    .orderBy(asc(setTypeFields.position))
    .all();
}
