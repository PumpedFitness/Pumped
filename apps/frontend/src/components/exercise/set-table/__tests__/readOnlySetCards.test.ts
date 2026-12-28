import type { TFunction } from 'i18next';
import { buildReadOnlySetCards } from '../readOnlySetCards';
import type {
  ReadOnlyExerciseSet,
  ReadOnlyExerciseSetTableProps,
} from '../exerciseSetTableModel';

jest.mock('@/data/local/database', () => ({ db: {} }));

function set(
  id: string,
  weight: number,
  reps: number,
  setType = 'NORMAL',
): ReadOnlyExerciseSet {
  return {
    id,
    setType,
    restSeconds: null,
    fieldValues: [
      { fieldId: setType + ':weight', number: weight },
      { fieldId: setType + ':reps', number: reps },
    ],
  };
}

const props: ReadOnlyExerciseSetTableProps = {
  readOnly: true,
  weightUnit: 'kg',
  setTypeOptions: [],
  setTypesById: new Map(),
  sets: [set('a', 80, 7), set('b', 75, 8), set('c', 70, 9)],
  previousSets: [set('w', 30, 12, 'WARMUP'), set('x', 75, 8), set('y', 75, 8)],
};
const translate = ((key: string) => key) as TFunction;

it('pairs previous values and signed hints by set type and order', () => {
  const [first, second, extra] = buildReadOnlySetCards(translate, props);
  expect(first.previousSummary).toBe('75 kg × 8');
  expect(first.fields).toMatchObject([
    { previousValue: 75, comparisonHint: { label: '+5 kg', positive: true } },
    { previousValue: 8, comparisonHint: { label: '-1', positive: false } },
  ]);
  expect(second.fields[0].comparisonHint?.neutral).toBe(true);
  expect(extra.progressionBadgeText).toBe('progression.additionalSet');
});

it('converts both weights and differences to pounds', () => {
  const [first] = buildReadOnlySetCards(translate, {
    ...props,
    weightUnit: 'lbs',
  });
  expect(first.previousSummary).toBe('165.35 lbs × 8');
  const field = first.fields[0];
  if (!('previousValue' in field)) throw new Error('Expected previous weight');
  expect(field.previousValue).toBeCloseTo(165.35, 2);
  expect(field).toMatchObject({
    comparisonHint: { label: '+11.02 lbs' },
  });
});

it('does not mark a first session as additional', () => {
  const [first] = buildReadOnlySetCards(translate, {
    ...props,
    previousSets: undefined,
  });
  expect(first.progressionBadgeText).toBeUndefined();
  expect(first.fields[0].comparisonHint).toBeUndefined();
});
