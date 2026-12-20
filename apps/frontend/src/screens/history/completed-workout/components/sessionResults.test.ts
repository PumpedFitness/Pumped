import type { TFunction } from 'i18next';
import type { SetTypeWithFields } from '@/types/setType';
import { buildReadOnlySetCards } from '@/components/exercise/set-table/readOnlySetCards';
import { buildTemplateSetCards } from '@/components/exercise/set-table/exerciseSetTableModel';
import { sessionResults } from './sessionResults';

jest.mock('@/data/local/database', () => ({ db: {} }));
const t = ((key: string) => key) as TFunction;
const custom: SetTypeWithFields = {
  id: 'custom',
  name: 'Tempo hold',
  icon: null,
  color: 'sage',
  isBuiltIn: false,
  position: 0,
  defaultRestSeconds: null,
  progressionGoal: { kind: 'none' },
  fields: (
    [
      { id: 'hold', name: 'Pause', dataType: 'range', unit: 'seconds' },
      {
        id: 'effort',
        name: 'Intensity',
        dataType: 'number',
        unit: 'percentage',
      },
      { id: 'straps', name: 'Straps', dataType: 'boolean', unit: null },
      { id: 'cue', name: 'Technique', dataType: 'text', unit: null },
    ] as const
  ).map((field, position) => ({
    ...field,
    position,
    setTypeId: 'custom',
    config: {},
  })),
};
const context = {
  setTypeOptions: [],
  setTypesById: new Map([[custom.id, custom]]),
  weightUnit: 'kg' as const,
};
const set = {
  id: 'a',
  setType: 'custom',
  restSeconds: null,
  fieldValues: [
    { fieldId: 'hold', number: 8 },
    { fieldId: 'effort', number: 75 },
    { fieldId: 'straps', bool: true },
    { fieldId: 'cue', text: 'Slow eccentric' },
  ],
};

it('shows custom labels, units and actual values alongside previous results by field id', () => {
  const cards = buildReadOnlySetCards(t, {
    ...context,
    readOnly: true,
    sets: [set],
    previousSets: [
      {
        ...set,
        fieldValues: [
          { fieldId: 'effort', number: 80 },
          { fieldId: 'hold', number: 6 },
        ],
      },
    ],
  });
  const [row] = sessionResults(cards, t);
  expect(row.compact).toBe(false);
  expect(row.card.setTypeLabel).toBe('Tempo hold');
  expect(row.fields).toMatchObject([
    { label: 'Pause s', value: '8', previous: '6', hint: { label: '+2s' } },
    {
      label: 'Intensity %',
      value: '75',
      previous: '80',
      hint: { label: '-5%' },
    },
    { label: 'Straps', value: 'setField.boolean.on' },
    { label: 'Technique', value: 'Slow eccentric' },
  ]);
});

it('preserves archived custom fields when the type is gone', () => {
  const cards = buildReadOnlySetCards(t, {
    ...context,
    setTypesById: new Map(),
    readOnly: true,
    sets: [
      {
        ...set,
        fieldDefinitions: custom.fields.map(({ id, name, unit }) => ({
          fieldId: id,
          name,
          unit,
        })),
      },
    ],
  });
  expect(sessionResults(cards, t)[0].fields.map(field => field.value)).toEqual([
    '8',
    '75',
    'setField.boolean.on',
    'Slow eccentric',
  ]);
});

it('edits a custom template field without dropping the other targets', () => {
  const onChangeSet = jest.fn();
  const target = {
    ...set,
    fieldValues: [
      { fieldId: 'hold', range: { min: 5, max: 10 } },
      ...set.fieldValues.slice(1),
    ],
  };
  const [card] = buildTemplateSetCards(t, {
    ...context,
    sets: [target],
    onChangeSet,
    onRemoveSet: jest.fn(),
  });
  expect(card.fields.map(field => field.kind)).toEqual([
    'range',
    'number',
    'boolean',
    'text',
  ]);
  const cue = card.fields[3];
  if (cue.kind !== 'text') throw new Error('Expected text field');
  cue.onChange('Slow start');
  expect(onChangeSet).toHaveBeenCalledWith(0, {
    ...target,
    fieldValues: [
      ...target.fieldValues.slice(0, 3),
      { fieldId: 'cue', text: 'Slow start' },
    ],
  });
});

it('changes compact headings when the next set uses different custom fields', () => {
  const sets = ['Distance', 'Distance', 'Cadence'].map((name, index) => ({
    id: String(index),
    setType: name,
    restSeconds: null,
    fieldValues: [{ fieldId: name, number: 10 }],
    fieldDefinitions: [{ fieldId: name, name }],
  }));
  const rows = sessionResults(
    buildReadOnlySetCards(t, { ...context, readOnly: true, sets }),
    t,
  );
  expect(rows.map(row => row.showHeader)).toEqual([true, false, true]);
  expect(rows[2].fields[0]).toMatchObject({ label: 'Cadence', value: '10' });
});
