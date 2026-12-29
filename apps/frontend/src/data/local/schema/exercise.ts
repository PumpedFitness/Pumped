import { index, sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { jsonArray } from './columns';

export const exercises = sqliteTable(
  'exercise',
  {
    id: text('id').primaryKey().notNull(),
    name: text('name').notNull(),
    description: text('description'),
    howTo: text('how_to'),
    typeId: text('type_id'),
    picture: text('picture'),
    muscleGroups: jsonArray<string>()('muscle_groups').notNull(),
    createdAt: integer('created_at').notNull(),
    importId: integer('import_id'),
    importEditedAt: integer('import_edited_at'),
  },
  table => [index('idx_exercise_import').on(table.importId)],
);
