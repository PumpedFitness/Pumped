// Completed workout session reads/writes. Plain functions over the local
// database — always consumed through domain hooks (useWorkoutHistory,
// useCurrentWorkout). Writes notify table subscribers.

import { randomUUID } from 'expo-crypto';
import {
  asc,
  or,
  exists,
  gte,
  lt,
  and,
  inArray,
  countDistinct,
  count,
  min,
  desc,
  eq,
  isNotNull,
} from 'drizzle-orm';
import { i18n } from '@/i18n';
import type { SetTypeId, WorkoutTemplateColor } from '@/types/enums';
import type { IconName } from '@pumped/ui/icons/ClayIcon';
import type {
  PerformedSet,
  SetFieldValue,
  WorkoutSessionDetails,
} from '@/types/workout';
import { db } from '@/data/local/database';
import { snapshotFieldDefinitions } from '@/data/local/sets/fieldValueSnapshots';
import { loadSetFields } from '@/data/local/sets/loadSetFields';
import { notifyTableChanged } from '@/data/local/tableVersions';
import { performedSets, workoutSessions } from '@/data/local/schema';
import { LOCAL_USER_ID, requireText } from './validation';
import { workoutDraft } from '../schema/workoutDraft';
import type { SaveWorkoutTemplateInput } from '@/types/workoutTemplateInput';
import {
  WORKOUT_TEMPLATE_TABLES,
  writeWorkoutTemplate,
  assertTemplateExists,
} from './templates';

type PerformedSetInput = {
  id?: string;
  exerciseId: string;
  exercisePosition: number;
  setPosition: number;
  /** Opaque grouping token for the superset this set belonged to. Deliberately
   *  not a foreign key — the template it came from may later be edited away. */
  supersetId?: string | null;
  setType: SetTypeId;
  restSeconds?: number | null;
  fieldValues?: SetFieldValue[];
  performedAt?: number;
};

export type SaveCompletedWorkoutInput = {
  id?: string;
  workoutTemplateId?: string | null;
  name: string;
  startedAt: number;
  endedAt: number;
  notes?: string | null;
  // Visual identity snapshotted onto the session (see schema/workoutSession.ts).
  color?: WorkoutTemplateColor | null;
  icon?: IconName | null;
  picture?: string | null;
  sets: PerformedSetInput[];
};

// Count a movement once per finished workout, regardless of set count.
export function exerciseWorkoutCounts() {
  const rows = db
    .select({
      id: performedSets.exerciseId,
      count: countDistinct(performedSets.workoutSessionId),
    })
    .from(performedSets)
    .innerJoin(
      workoutSessions,
      eq(workoutSessions.id, performedSets.workoutSessionId),
    )
    .where(isNotNull(workoutSessions.endedAt))
    .groupBy(performedSets.exerciseId)
    .all();
  return new Map(rows.map(row => [row.id, row.count]));
}

export function getWorkoutSession(
  sessionId: string,
): WorkoutSessionDetails | null {
  const session = db
    .select()
    .from(workoutSessions)
    .where(eq(workoutSessions.id, sessionId))
    .get();

  if (!session) {
    return null;
  }

  const sets: PerformedSet[] = db
    .select()
    .from(performedSets)
    .where(eq(performedSets.workoutSessionId, sessionId))
    .orderBy(
      asc(performedSets.exercisePosition),
      asc(performedSets.setPosition),
    )
    .all();

  return { ...session, sets };
}

export function completedInRange(from: number, until: number) {
  return db
    .select()
    .from(workoutSessions)
    .where(
      and(
        isNotNull(workoutSessions.endedAt),
        gte(workoutSessions.startedAt, from),
        lt(workoutSessions.startedAt, until),
      ),
    )
    .orderBy(desc(workoutSessions.startedAt))
    .all();
}

export function weekCompletions(from: number, until: number) {
  const sessions = completedInRange(from, until);
  if (!sessions.length) return [];
  const rows = db
    .select({
      id: performedSets.workoutSessionId,
      exerciseId: performedSets.exerciseId,
    })
    .from(performedSets)
    .where(
      inArray(
        performedSets.workoutSessionId,
        sessions.map(s => s.id),
      ),
    )
    .orderBy(asc(performedSets.exercisePosition))
    .all();
  const grouped = new Map<string, { exerciseId: string }[]>();
  for (const row of rows) {
    const sets = grouped.get(row.id);
    if (sets) sets.push(row);
    else grouped.set(row.id, [row]);
  }
  return sessions.map(session => ({
    ...session,
    sets: grouped.get(session.id) ?? [],
  }));
}

export function latestExerciseSets(ids: string[]) {
  const latest = new Map<string, PerformedSet[]>();
  if (!ids.length) return latest;
  // The date index lets SQLite stop at the first matching completed workout.
  const rows = db
    .select()
    .from(performedSets)
    .where(
      or(
        ...[...new Set(ids)].map(id => {
          const containing = db
            .select({ id: performedSets.id })
            .from(performedSets)
            .where(
              and(
                eq(performedSets.workoutSessionId, workoutSessions.id),
                eq(performedSets.exerciseId, id),
              ),
            );
          const last = db
            .select({ id: workoutSessions.id })
            .from(workoutSessions)
            .where(and(isNotNull(workoutSessions.endedAt), exists(containing)))
            .orderBy(desc(workoutSessions.startedAt), desc(workoutSessions.id))
            .limit(1);
          return and(
            eq(performedSets.exerciseId, id),
            eq(performedSets.workoutSessionId, last),
          );
        }),
      ),
    )
    .orderBy(
      asc(performedSets.exercisePosition),
      asc(performedSets.setPosition),
    )
    .all();
  for (const set of rows) {
    const sets = latest.get(set.exerciseId);
    if (sets) sets.push(set);
    else latest.set(set.exerciseId, [set]);
  }
  return latest;
}

// A first calendar visit still needs prior records. Fetch just the fields
// used in the comparison, bounding decoded JSON to one batch at a time.
export function* recordInputs() {
  const headers = db
    .select({
      id: workoutSessions.id,
      startedAt: workoutSessions.startedAt,
      endedAt: workoutSessions.endedAt,
    })
    .from(workoutSessions)
    .where(isNotNull(workoutSessions.endedAt))
    .all();
  headers.sort((a, b) => a.startedAt - b.startedAt || a.id.localeCompare(b.id));
  const batchSize = 256;
  for (let i = 0; i < headers.length; i += batchSize) {
    const page = headers.slice(i, i + batchSize);
    const rows = db
      .select({
        id: performedSets.id,
        workoutSessionId: performedSets.workoutSessionId,
        exerciseId: performedSets.exerciseId,
        setType: performedSets.setType,
        fieldValues: performedSets.fieldValues,
      })
      .from(performedSets)
      .where(
        inArray(
          performedSets.workoutSessionId,
          page.map(row => row.id),
        ),
      )
      .orderBy(
        asc(performedSets.workoutSessionId),
        asc(performedSets.exercisePosition),
        asc(performedSets.setPosition),
      )
      .all();
    const bySession = new Map<string, typeof rows>();
    for (const row of rows) {
      const list = bySession.get(row.workoutSessionId);
      if (list) list.push(row);
      else bySession.set(row.workoutSessionId, [row]);
    }
    for (const header of page)
      yield { ...header, sets: bySession.get(header.id) ?? [] };
  }
}

export type HistoryWindow = { from: number; until: number };

export function historySummary() {
  return db
    .select({ total: count(), earliest: min(workoutSessions.startedAt) })
    .from(workoutSessions)
    .where(isNotNull(workoutSessions.endedAt))
    .get()!;
}

export function listCompletedWorkouts(
  range?: HistoryWindow,
): WorkoutSessionDetails[] {
  const predicate = and(
    isNotNull(workoutSessions.endedAt),
    range && gte(workoutSessions.startedAt, range.from),
    range && lt(workoutSessions.startedAt, range.until),
  );
  const sessions = db
    .select()
    .from(workoutSessions)
    .where(predicate)
    .orderBy(desc(workoutSessions.startedAt))
    .all();
  if (!sessions.length) return [];
  const grouped = new Map<string, PerformedSet[]>();
  const rows = db
    .select()
    .from(performedSets)
    .where(
      range
        ? inArray(
            performedSets.workoutSessionId,
            db
              .select({ id: workoutSessions.id })
              .from(workoutSessions)
              .where(predicate),
          )
        : undefined,
    )
    .orderBy(
      asc(performedSets.workoutSessionId),
      asc(performedSets.exercisePosition),
      asc(performedSets.setPosition),
    )
    .all();
  for (const row of rows) {
    const sets = grouped.get(row.workoutSessionId);
    if (sets) sets.push(row);
    else grouped.set(row.workoutSessionId, [row]);
  }
  return sessions.map(session => ({
    ...session,
    sets: grouped.get(session.id) ?? [],
  }));
}

export function deleteWorkoutSession(sessionId: string): void {
  db.transaction(tx => {
    tx.delete(performedSets)
      .where(eq(performedSets.workoutSessionId, sessionId))
      .run();
    tx.delete(workoutSessions).where(eq(workoutSessions.id, sessionId)).run();
  });

  notifyTableChanged(workoutSessions, performedSets);
}

export function saveCompletedWorkout(
  input: SaveCompletedWorkoutInput,
  template?: SaveWorkoutTemplateInput,
): string {
  const sessionId = input.id ?? randomUUID();
  const name = requireText(input.name, i18n.t('errors.fields.workoutName'));

  if (input.endedAt < input.startedAt) {
    throw new Error(i18n.t('errors.endBeforeStart'));
  }

  if (input.workoutTemplateId) {
    assertTemplateExists(input.workoutTemplateId);
  }

  const fieldRows = loadSetFields();
  const fieldsBySetType = new Map<string, typeof fieldRows>();
  fieldRows.forEach(field => {
    const fields = fieldsBySetType.get(field.setTypeId) ?? [];
    fields.push(field);
    fieldsBySetType.set(field.setTypeId, fields);
  });

  db.transaction(tx => {
    if (template) writeWorkoutTemplate(tx, template);
    const existing = tx
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.id, sessionId))
      .get();

    if (existing) {
      tx.update(workoutSessions)
        .set({
          workoutTemplateId: input.workoutTemplateId ?? null,
          name,
          startedAt: input.startedAt,
          endedAt: input.endedAt,
          notes: input.notes ?? null,
          color: input.color ?? null,
          icon: input.icon ?? null,
          picture: input.picture ?? null,
        })
        .where(eq(workoutSessions.id, sessionId))
        .run();
    } else {
      tx.insert(workoutSessions)
        .values({
          id: sessionId,
          userId: LOCAL_USER_ID,
          workoutTemplateId: input.workoutTemplateId ?? null,
          name,
          startedAt: input.startedAt,
          endedAt: input.endedAt,
          notes: input.notes ?? null,
          color: input.color ?? null,
          icon: input.icon ?? null,
          picture: input.picture ?? null,
        })
        .run();
    }

    tx.delete(performedSets)
      .where(eq(performedSets.workoutSessionId, sessionId))
      .run();

    if (input.sets.length > 0) {
      tx.insert(performedSets)
        .values(
          input.sets.map(set => ({
            id: set.id ?? randomUUID(),
            workoutSessionId: sessionId,
            exerciseId: set.exerciseId,
            exercisePosition: set.exercisePosition,
            setPosition: set.setPosition,
            supersetId: set.supersetId ?? null,
            setType: set.setType,
            restSeconds: set.restSeconds ?? null,
            fieldDefinitions: snapshotFieldDefinitions(
              set.fieldValues ?? [],
              fieldsBySetType.get(set.setType) ?? [],
            ),
            fieldValues: set.fieldValues ?? [],
            performedAt: set.performedAt ?? Date.now(),
          })),
        )
        .run();
    }
    tx.delete(workoutDraft).run();
  });
  notifyTableChanged(
    workoutSessions,
    performedSets,
    ...(template ? WORKOUT_TEMPLATE_TABLES : []),
  );
  return sessionId;
}

export function setWorkoutSessionTemplate(
  sessionId: string,
  workoutTemplateId: string,
): void {
  db.update(workoutSessions)
    .set({ workoutTemplateId })
    .where(eq(workoutSessions.id, sessionId))
    .run();

  notifyTableChanged(workoutSessions);
}
