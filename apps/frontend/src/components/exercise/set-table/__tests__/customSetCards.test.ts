import type { TFunction } from 'i18next';
import type { SetTypeWithFields } from '@/types/setType';
import { buildReadOnlySetCards } from '../readOnlySetCards';
import { buildTemplateSetCards } from '../exerciseSetTableModel';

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
  standalone: true,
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
          { fieldId: 'straps', bool: false },
          { fieldId: 'cue', text: 'Old note' },
        ],
      },
    ],
  });
  expect(cards[0].previousSummary).toBe('6 s × 80% × setField.boolean.off');
  expect(cards[0].setTypeLabel).toBe('Tempo hold');
  expect(cards[0].fields).toMatchObject([
    { label: 'Pause', unit: 's', value: 8, comparisonHint: { label: '+2s' } },
    {
      label: 'Intensity',
      unit: '%',
      value: 75,
      comparisonHint: { label: '-5%' },
    },
    { label: 'Straps', value: true },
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
  expect(cards[0].fields).toMatchObject([
    { value: 8 },
    { value: 75 },
    { value: true },
    { value: 'Slow eccentric' },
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

it('uses one ordered comparison for working sets and custom sets without repeating notes', () => {
  const previous = {
    ...set,
    fieldValues: [
      { fieldId: 'hold', number: 0 },
      { fieldId: 'straps', bool: true },
    ],
  };
  const [card, extra] = buildReadOnlySetCards(t, {
    ...context,
    readOnly: true,
    sets: [set, { ...set, id: 'extra' }],
    previousSets: [previous],
  });
  expect(card.previousSummary).toBe('0 s × — × setField.boolean.on');
  expect(extra.previousSummary).toBeUndefined();
  expect(extra.progressionBadgeText).toBe('progression.additionalSet');
});
