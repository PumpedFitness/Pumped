import type { TFunction } from 'i18next';
import {
  formatSetNumber,
  type SetCardField,
  type SetCardModel,
} from '@/components/exercise/set-table/exerciseSetTableModel';

function fieldResult(field: SetCardField, t: TFunction) {
  const label =
    field.id.endsWith(':weight') && field.unit
      ? field.unit
      : [field.label, field.unit].filter(Boolean).join(' ');
  if (field.kind === 'number')
    return {
      label,
      value: formatSetNumber(field.value) || '—',
      previous: formatSetNumber(field.previousValue ?? null) || '—',
    };
  if (field.kind === 'boolean')
    return {
      label,
      value: t(field.value ? 'setField.boolean.on' : 'setField.boolean.off'),
    };
  if (field.kind === 'text') return { label, value: field.value || '—' };
  // Logged ranges are converted to scalar results by buildCardField.
  return { label, value: '—' };
}

export function sessionResults(cards: SetCardModel[], t: TFunction) {
  let lastColumns: string[] = [];
  return cards.map(card => {
    const fields = card.fields.map(field => ({
      id: field.id,
      hint: field.comparisonHint,
      ...fieldResult(field, t),
    }));
    const compact =
      fields.length > 0 &&
      fields.length <= 2 &&
      card.fields.every(field => field.kind === 'number');
    const columns = compact ? fields.map(field => field.label) : [];
    const showHeader =
      compact &&
      (columns.length !== lastColumns.length ||
        columns.some((label, i) => label !== lastColumns[i]));
    lastColumns = columns;
    return { card, fields, compact, showHeader };
  });
}
