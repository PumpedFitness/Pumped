import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const workoutDraft = sqliteTable('workout_draft', {
  slot: integer('slot').primaryKey(),
  payload: text('payload').notNull(),
});
