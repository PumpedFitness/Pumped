import { switchSetFields } from '../switchSetFields';
import type { SetTypeFieldDef } from '@/types/setType';

function fields(type: string, names: string[]): SetTypeFieldDef[] {
  return names.map((name, position) => ({
    name,
    id: type + ':' + name,
    setTypeId: type,
    position,
    dataType: 'number',
    unit: name === 'weight' ? 'amount' : null,
    config: {},
  }));
}
const normal = fields('NORMAL', ['weight', 'reps']);
const warmup = fields('WARMUP', ['weight', 'reps']);
const max = fields('MAX_EFFORT', ['weight', 'reps', 'rpe']);
it('shares edits across types, restores hidden values and respects explicit clearing', () => {
  const initial = {
    fieldValues: max.map((field, i) => ({
      fieldId: field.id,
      number: [0, 6, 9][i],
    })),
  };
  const a = switchSetFields(initial, max, normal);
  expect(a.fieldValues).toEqual([
    { fieldId: 'NORMAL:weight', number: 0 },
    { fieldId: 'NORMAL:reps', number: 6 },
  ]);
  const b = switchSetFields(a, normal, warmup);
  expect(b.fieldValues.map(item => item.fieldId)).toEqual([
    'WARMUP:weight',
    'WARMUP:reps',
  ]);
  const c = switchSetFields(
    { ...b, fieldValues: [{ fieldId: 'WARMUP:weight', number: 70 }] },
    warmup,
    max,
  );
  expect(c.fieldValues).toEqual([
    { fieldId: 'MAX_EFFORT:weight', number: 70 },
    { fieldId: 'MAX_EFFORT:rpe', number: 9 },
  ]);
});
it('keeps distinct units separate and restores false and text', () => {
  const old = fields('old', ['straps', 'notes', 'hold']);
  old[0].dataType = 'boolean';
  old[1].dataType = 'text';
  old[2].unit = 'seconds';
  const next = fields('new', ['hold']);
  const initial = {
    fieldValues: [
      { fieldId: 'old:straps', bool: false },
      { fieldId: 'old:notes', text: 'pause' },
      { fieldId: 'old:hold', number: 5 },
    ],
  };
  const hidden = switchSetFields(initial, old, next);
  expect(hidden.fieldValues).toEqual([]);
  expect(switchSetFields(hidden, next, old).fieldValues).toEqual(
    initial.fieldValues,
  );
});
