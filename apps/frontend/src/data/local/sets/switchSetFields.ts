import type { SetTypeFieldDef } from '@/types/setType';
import type { SetFieldValue } from '@/types/workout';

// A field belongs to one set type. Match the same input across types without
// confusing different units or duplicate custom fields with the same name.
function fieldKeys(fields: SetTypeFieldDef[]) {
  const counts = new Map<string, number>();
  return fields.map(field => {
    const kind = field.dataType === 'range' ? 'number' : field.dataType;
    const key = JSON.stringify([
      field.name.trim().toLowerCase(),
      field.unit,
      kind,
    ]);
    const occurrence = counts.get(key) ?? 0;
    counts.set(key, occurrence + 1);
    return { id: field.id, key: key + occurrence };
  });
}

type SetDraft = {
  fieldValues: SetFieldValue[];
  hiddenValues?: ReadonlyMap<string, SetFieldValue>;
};

export function switchSetFields(
  set: SetDraft,
  from: SetTypeFieldDef[],
  to: SetTypeFieldDef[],
): SetDraft {
  const hiddenValues = new Map(set.hiddenValues);
  for (const { id, key } of fieldKeys(from)) {
    const value = set.fieldValues.find(item => item.fieldId === id);
    if (value) hiddenValues.set(key, value);
    else hiddenValues.delete(key);
  }
  const fieldValues = fieldKeys(to).flatMap(({ id, key }) => {
    const value = hiddenValues.get(key);
    hiddenValues.delete(key);
    return value ? [{ ...value, fieldId: id }] : [];
  });
  return { fieldValues, hiddenValues };
}
