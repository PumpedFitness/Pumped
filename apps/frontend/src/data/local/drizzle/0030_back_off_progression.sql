UPDATE `set_type`
SET `progression_goal` = '{"kind":"percentage","basis":"estimated1Rm","percent":75}'
WHERE `id` = 'BACK_OFF' AND `is_built_in` = 1
  AND `progression_goal` = '{"kind":"none"}';
