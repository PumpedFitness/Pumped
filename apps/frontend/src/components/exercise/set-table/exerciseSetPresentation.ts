import type { TFunction } from 'i18next';
import type { EditableExerciseSet } from '@/types/exercise';
import type { SetTypeOption } from './exerciseSetTableModel';

// Summarises an exercise's sets grouped by set type, in first-seen order, using
// the resolved set-type labels (built-in i18n names or custom tag names).
export function formatExerciseSetSummary(
  t: TFunction,
  sets: EditableExerciseSet[],
  setTypeOptions: SetTypeOption[],
): string {
  const labelById = new Map(
    setTypeOptions.map(option => [option.value, option.label] as const),
  );
  const counts = new Map<string, number>();
  const order: string[] = [];
  sets.forEach(set => {
    if (!counts.has(set.setType)) {
      order.push(set.setType);
    }
    counts.set(set.setType, (counts.get(set.setType) ?? 0) + 1);
  });

  const breakdown = order
    .map(id => ({
      count: counts.get(id) ?? 0,
      label: labelById.get(id) ?? id,
    }))
    .filter(item => item.count > 0)
    .map(item =>
      t('setTable.summaryItem', { count: item.count, type: item.label }),
    )
    .join(', ');

  return breakdown
    ? `${t('common.set', { count: sets.length })}: ${breakdown}`
    : '';
}
