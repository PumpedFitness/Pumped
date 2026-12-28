-- Change only the original built-in +1 rep default. Preserve all overrides.
UPDATE `set_type` SET `progression_goal` = '{"kind":"none"}'
WHERE `id` = 'NORMAL' AND `is_built_in` = 1
  AND `progression_goal` = '{"kind":"linear","fieldId":"NORMAL:reps","increment":1}';
