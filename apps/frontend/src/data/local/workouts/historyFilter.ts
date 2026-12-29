import { and, desc, eq, gte, lt, inArray, isNotNull, or } from 'drizzle-orm';
import { db } from '../database';
import { workoutSessions } from '../schema';
export type HistoryWindow = { from: number; until: number };
export type HistoryFilter =
  | HistoryWindow
  | { limit: number }
  | { since: number; templateId?: string };

export const newestFirst = [
  desc(workoutSessions.startedAt),
  desc(workoutSessions.id),
];

function latestIds(limit: number, templateId?: string) {
  return db
    .select({ id: workoutSessions.id })
    .from(workoutSessions)
    .where(
      and(
        isNotNull(workoutSessions.endedAt),
        templateId
          ? eq(workoutSessions.workoutTemplateId, templateId)
          : undefined,
      ),
    )
    .orderBy(...newestFirst)
    .limit(limit);
}

export function completedFilter(filter?: HistoryFilter) {
  const complete = isNotNull(workoutSessions.endedAt);
  if (!filter) return complete;
  if ('limit' in filter)
    return inArray(workoutSessions.id, latestIds(filter.limit));
  if ('since' in filter)
    return and(
      complete,
      or(
        gte(workoutSessions.startedAt, filter.since),
        filter.templateId
          ? inArray(workoutSessions.id, latestIds(3, filter.templateId))
          : undefined,
      ),
    );
  return and(
    complete,
    gte(workoutSessions.startedAt, filter.from),
    lt(workoutSessions.startedAt, filter.until),
  );
}
