// Completed workout session reads/writes. Plain functions over the local
// database — always consumed through domain hooks (useWorkoutHistory,
// useCurrentWorkout). Writes notify table subscribers.

import { randomUUID } from 'expo-crypto';
import {
  asc,
  gte,
  lt,
  and,
  inArray,
  countDistinct,
  desc,
  eq,
  isNotNull,
} from 'drizzle-orm';
import { i18n } from '@/i18n';
import type { SetTypeId, WorkoutTemplateColor } from '@/data/local/enums';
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
import {
  WORKOUT_TEMPLATE_TABLES,
  writeWorkoutTemplate,
  type SaveWorkoutTemplateInput,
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
  const rows = db
    .select({ set: performedSets })
    .from(performedSets)
    .innerJoin(
      workoutSessions,
      eq(workoutSessions.id, performedSets.workoutSessionId),
    )
    .where(
      and(
        isNotNull(workoutSessions.endedAt),
        inArray(performedSets.exerciseId, ids),
      ),
    )
    .orderBy(
      desc(workoutSessions.startedAt),
      asc(performedSets.exercisePosition),
      asc(performedSets.setPosition),
    )
    .all();
  for (const { set } of rows) {
    const sets = latest.get(set.exerciseId);
    if (!sets) latest.set(set.exerciseId, [set]);
    else if (sets[0]?.workoutSessionId === set.workoutSessionId) sets.push(set);
  }
  return latest;
}

export function listCompletedWorkouts(): WorkoutSessionDetails[] {
  const sessions = db
    .select()
    .from(workoutSessions)
    .where(isNotNull(workoutSessions.endedAt))
    .orderBy(desc(workoutSessions.startedAt))
    .all();
  const grouped = new Map<string, PerformedSet[]>();
  const rows = db
    .select()
    .from(performedSets)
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
