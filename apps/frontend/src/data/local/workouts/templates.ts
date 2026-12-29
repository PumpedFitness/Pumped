// Workout template reads/writes. Plain functions over the local database —
// Used by shared hooks and application operations.
// Writes notify table subscribers so every mounted reader re-renders.

import { randomUUID } from 'expo-crypto';
import { asc, eq, inArray } from 'drizzle-orm';
import { i18n } from '@/i18n';
import type {
  WorkoutTemplateSetInput,
  WorkoutTemplateExerciseInput,
  SaveWorkoutTemplateInput,
} from '@/types/workoutTemplateInput';
import type {
  WorkoutTemplate,
  WorkoutTemplateExercise,
  WorkoutTemplateSuperset,
} from '@/types/workout';
import { db } from '@/data/local/database';
import { notifyTableChanged } from '@/data/local/tableVersions';
import {
  schedules,
  scheduleSlots,
  workoutTemplateExercises,
  workoutTemplateSets,
  workoutTemplateSupersets,
  workoutTemplates,
} from '@/data/local/schema';
import { LOCAL_USER_ID, requireText } from './validation';

function validateTemplateSet(
  set: WorkoutTemplateSetInput,
): WorkoutTemplateSetInput {
  if (
    set.restSeconds !== null &&
    set.restSeconds !== undefined &&
    (!Number.isInteger(set.restSeconds) || set.restSeconds < 0)
  ) {
    throw new Error(i18n.t('errors.restSecondsPositive'));
  }
  // Structural sanity only — per-field bounds/required are enforced at the UI
  // layer where the set type's field defs are in scope.
  (set.fieldValues ?? []).forEach(value => {
    if (value.number != null && !Number.isFinite(value.number)) {
      throw new Error(i18n.t('errors.fieldValueInvalid'));
    }
    if (value.range) {
      const { min, max } = value.range;
      if (
        (min != null && !Number.isFinite(min)) ||
        (max != null && !Number.isFinite(max)) ||
        (min != null && max != null && min > max)
      ) {
        throw new Error(i18n.t('errors.fieldValueInvalid'));
      }
    }
  });

  return set;
}

export function assertTemplateExists(templateId: string): void {
  const template = db
    .select({ id: workoutTemplates.id })
    .from(workoutTemplates)
    .where(eq(workoutTemplates.id, templateId))
    .get();

  if (!template) {
    throw new Error(i18n.t('errors.templateNotFound'));
  }
}

function hydrateTemplates(id?: string): WorkoutTemplate[] {
  const templates = db
    .select()
    .from(workoutTemplates)
    .where(id === undefined ? undefined : eq(workoutTemplates.id, id))
    .orderBy(asc(workoutTemplates.name))
    .all();
  if (!templates.length) return [];
  const groups = db
    .select()
    .from(workoutTemplateSupersets)
    .where(
      id === undefined
        ? undefined
        : eq(workoutTemplateSupersets.workoutTemplateId, id),
    )
    .all();
  const exercises = db
    .select()
    .from(workoutTemplateExercises)
    .where(
      id === undefined
        ? undefined
        : eq(workoutTemplateExercises.workoutTemplateId, id),
    )
    .orderBy(asc(workoutTemplateExercises.position))
    .all();
  const sets = db
    .select()
    .from(workoutTemplateSets)
    .where(
      id === undefined
        ? undefined
        : inArray(
            workoutTemplateSets.workoutTemplateExerciseId,
            db
              .select({ id: workoutTemplateExercises.id })
              .from(workoutTemplateExercises)
              .where(eq(workoutTemplateExercises.workoutTemplateId, id)),
          ),
    )
    .orderBy(asc(workoutTemplateSets.position))
    .all();
  const byTemplate = new Map<string, WorkoutTemplate>();
  const byExercise = new Map<string, WorkoutTemplateExercise>();
  for (const template of templates)
    byTemplate.set(template.id, { ...template, supersets: [], exercises: [] });
  for (const { workoutTemplateId, ...group } of groups)
    byTemplate.get(workoutTemplateId)?.supersets.push(group);
  for (const { workoutTemplateId, ...row } of exercises) {
    const exercise = { ...row, sets: [] };
    byExercise.set(row.id, exercise);
    byTemplate.get(workoutTemplateId)?.exercises.push(exercise);
  }
  for (const { workoutTemplateExerciseId, ...set } of sets)
    byExercise.get(workoutTemplateExerciseId)?.sets.push(set);
  return [...byTemplate.values()];
}

export function getWorkoutTemplate(templateId: string): WorkoutTemplate | null {
  return hydrateTemplates(templateId)[0] ?? null;
}

export function listWorkoutTemplates(): WorkoutTemplate[] {
  return hydrateTemplates();
}

export type TemplateTx = Parameters<
  Parameters<(typeof db)['transaction']>[0]
>[0];

function upsertTemplateRow(
  tx: TemplateTx,
  templateId: string,
  input: SaveWorkoutTemplateInput,
  now: number,
): void {
  const shared = {
    name: requireText(input.name, i18n.t('errors.fields.templateName')),
    description: input.description ?? null,
    updatedAt: now,
  };
  const existing = tx
    .select()
    .from(workoutTemplates)
    .where(eq(workoutTemplates.id, templateId))
    .get();

  if (existing) {
    tx.update(workoutTemplates)
      .set({
        ...shared,
        color: input.color ?? existing.color,
        icon: input.icon ?? null,
        picture: input.picture ?? null,
      })
      .where(eq(workoutTemplates.id, templateId))
      .run();
  } else {
    tx.insert(workoutTemplates)
      .values({
        ...shared,
        id: templateId,
        userId: LOCAL_USER_ID,
        color: input.color ?? 'TERRACOTTA',
        icon: input.icon ?? null,
        picture: input.picture ?? null,
        createdAt: now,
      })
      .run();
  }
}

// Rewrites the superset rows and returns a map from the input's client-side
// keys to the freshly minted row ids. Children are wiped and reinserted on every
// save, so a key from the draft never survives as a row id — resolving through
// this map is what keeps membership pointing at a row that exists.
function replaceTemplateSupersets(
  tx: TemplateTx,
  templateId: string,
  supersets: WorkoutTemplateSuperset[],
): Map<string, string> {
  tx.delete(workoutTemplateSupersets)
    .where(eq(workoutTemplateSupersets.workoutTemplateId, templateId))
    .run();

  const rowIdByKey = new Map<string, string>();
  supersets.forEach(superset => {
    const rowId = randomUUID();
    rowIdByKey.set(superset.id, rowId);
    tx.insert(workoutTemplateSupersets)
      .values({
        id: rowId,
        workoutTemplateId: templateId,
        restSeconds: superset.restSeconds,
        transitionRestSeconds: superset.transitionRestSeconds,
      })
      .run();
  });
  return rowIdByKey;
}

function replaceTemplateChildren(
  tx: TemplateTx,
  templateId: string,
  exercises: WorkoutTemplateExerciseInput[],
  supersets: WorkoutTemplateSuperset[],
): void {
  tx.delete(workoutTemplateExercises)
    .where(eq(workoutTemplateExercises.workoutTemplateId, templateId))
    .run();
  const supersetRowIdByKey = replaceTemplateSupersets(
    tx,
    templateId,
    supersets,
  );

  exercises.forEach((exercise, exercisePosition) => {
    const exerciseRowId = randomUUID();
    tx.insert(workoutTemplateExercises)
      .values({
        id: exerciseRowId,
        workoutTemplateId: templateId,
        exerciseId: exercise.exerciseId,
        position: exercisePosition,
        typeId: exercise.typeId ?? null,
        color: exercise.color ?? null,
        supersetId: exercise.supersetId
          ? supersetRowIdByKey.get(exercise.supersetId) ?? null
          : null,
        goal: exercise.goal ?? null,
        notes: exercise.notes ?? null,
      })
      .run();

    if (exercise.sets.length > 0) {
      tx.insert(workoutTemplateSets)
        .values(
          exercise.sets.map((set, setPosition) => ({
            id: randomUUID(),
            workoutTemplateExerciseId: exerciseRowId,
            position: setPosition,
            setType: set.setType,
            restSeconds: set.restSeconds ?? null,
            progressionGoal: set.progressionGoal ?? null,
            fieldValues: set.fieldValues ?? [],
          })),
        )
        .run();
    }
  });
}

/**
 * Writes a template inside the caller's transaction and returns its id. For
 * callers that must save a template atomically with other rows (share
 * import); they own `notifyTableChanged`. Everyone else uses
 * `saveWorkoutTemplate`.
 */
export function writeWorkoutTemplate(
  tx: TemplateTx,
  input: SaveWorkoutTemplateInput,
): string {
  const templateId = input.id ?? randomUUID();
  const validatedExercises = input.exercises.map(exercise => ({
    ...exercise,
    sets: exercise.sets.map(validateTemplateSet),
  }));

  upsertTemplateRow(tx, templateId, input, Date.now());
  replaceTemplateChildren(
    tx,
    templateId,
    validatedExercises,
    input.supersets ?? [],
  );
  return templateId;
}

/** Tables a template write touches, for `notifyTableChanged`. */
export const WORKOUT_TEMPLATE_TABLES = [
  workoutTemplates,
  workoutTemplateSupersets,
  workoutTemplateExercises,
  workoutTemplateSets,
] as const;

export function saveWorkoutTemplate(
  input: SaveWorkoutTemplateInput,
): WorkoutTemplate {
  const templateId = db.transaction(tx => writeWorkoutTemplate(tx, input));

  notifyTableChanged(
    workoutTemplates,
    workoutTemplateSupersets,
    workoutTemplateExercises,
    workoutTemplateSets,
  );

  return getWorkoutTemplate(templateId)!;
}

export function deleteWorkoutTemplate(templateId: string): void {
  assertTemplateExists(templateId);
  db.delete(workoutTemplates).where(eq(workoutTemplates.id, templateId)).run();

  // Children (supersets, exercises, sets, owned schedules + slots) cascade via FK.
  notifyTableChanged(
    workoutTemplates,
    workoutTemplateSupersets,
    workoutTemplateExercises,
    workoutTemplateSets,
    schedules,
    scheduleSlots,
  );
}
