import { and, asc, count, desc, eq, isNotNull, sql } from 'drizzle-orm';
import { db } from '../database';
import { performedSets, workoutSessions } from '../schema';
import type { WorkoutSessionDetails } from '@/types/workout';

export function mostLoggedExerciseId() {
  return (
    db
      .select({ id: performedSets.exerciseId })
      .from(performedSets)
      .groupBy(performedSets.exerciseId)
      // Preserve the first encountered exercise when counts tie.
      .orderBy(desc(count()), asc(sql`min(rowid)`))
      .limit(1)
      .get()?.id ?? null
  );
}

export function completedExerciseSessions(
  exerciseId: string,
): WorkoutSessionDetails[] {
  if (!exerciseId) return [];
  const rows = db
    .select({ session: workoutSessions, set: performedSets })
    .from(performedSets)
    .innerJoin(
      workoutSessions,
      eq(workoutSessions.id, performedSets.workoutSessionId),
    )
    .where(
      and(
        eq(performedSets.exerciseId, exerciseId),
        isNotNull(workoutSessions.endedAt),
      ),
    )
    .orderBy(
      desc(workoutSessions.startedAt),
      asc(performedSets.exercisePosition),
      asc(performedSets.setPosition),
    )
    .all();
  const bySession = new Map<string, WorkoutSessionDetails>();
  for (const { session, set } of rows) {
    const match = bySession.get(session.id);
    if (match) match.sets.push(set);
    else bySession.set(session.id, { ...session, sets: [set] });
  }
  return [...bySession.values()];
}
