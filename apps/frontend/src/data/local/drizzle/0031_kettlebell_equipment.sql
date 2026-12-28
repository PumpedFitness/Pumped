INSERT OR IGNORE INTO exercise_type (id, name, created_at)
VALUES ('default-et-kettlebell', 'Kettlebell', CAST(strftime('%s', 'now') AS integer) * 1000);
--> statement-breakpoint
-- Consolidate exact custom matches after moving their exercise references.
UPDATE exercise
SET type_id = 'default-et-kettlebell'
WHERE type_id IN (
  SELECT id FROM exercise_type
  WHERE id <> 'default-et-kettlebell' AND lower(trim(name)) = 'kettlebell'
);
--> statement-breakpoint
DELETE FROM exercise_type
WHERE id <> 'default-et-kettlebell' AND lower(trim(name)) = 'kettlebell';
--> statement-breakpoint
-- Backfill explicit equipment names. Skip titles that suggest alternatives
-- or mixed equipment, and leave existing assignments intact.
WITH titles AS (
  SELECT id, ' ' || lower(name) || ' ' AS title
  FROM exercise
  WHERE type_id IS NULL
), ambiguous_words (word) AS (
  VALUES ('or'), ('oder'), ('vs'), ('without'), ('ohne'),
    ('barbell'), ('dumbbell'), ('cable'), ('band'), ('machine'), ('bodyweight'),
    ('langhantel'), ('kurzhantel'), ('kabelzug'), ('maschine')
)
UPDATE exercise
SET type_id = 'default-et-kettlebell'
WHERE id IN (
  SELECT id FROM titles
  WHERE (
    title GLOB '*[^a-z0-9]kettlebell[^a-z0-9]*'
    OR title GLOB '*[^a-z0-9]kugelhantel[^a-z0-9]*'
  )
  AND title NOT GLOB '*[+/&]*'
  AND NOT EXISTS (
    SELECT 1 FROM ambiguous_words
    WHERE title GLOB '*[^a-z0-9]' || word || '[^a-z0-9]*'
  )
);
