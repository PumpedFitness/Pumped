import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { asc } from 'drizzle-orm';

import { useRepository } from '@/data/local/useRepository';
import { setTypeFields, setTypes } from '@/data/local/schema';
import {
  builtInSetFieldLabelKey,
  builtInSetTypeColor,
  builtInSetTypeLabelKey,
} from '@/data/local/builtins';
import { normalizeProgressionGoal } from '@/domain/sets/progressionGoals';
import { deriveSetTypeColor } from '@/data/local/sets/setTypeColor';
import type { SetTypeFieldDef, SetTypeWithFields } from '@/types/setType';

export function useSetTypes() {
  const { t } = useTranslation();
  const typeRepo = useRepository(setTypes);
  const fieldRepo = useRepository(setTypeFields);
  const typeRows = useMemo(
    () => typeRepo.query({ orderBy: asc(setTypes.position) }),
    [typeRepo],
  );
  const fieldRows = useMemo(
    () => fieldRepo.query({ orderBy: asc(setTypeFields.position) }),
    [fieldRepo],
  );

  const items = useMemo<SetTypeWithFields[]>(() => {
    const resolveTypeName = (id: string, name: string) => {
      const key = builtInSetTypeLabelKey(id);
      return key ? t(key) : name;
    };
    const resolveFieldName = (id: string, name: string) => {
      const key = builtInSetFieldLabelKey(id);
      return key ? t(key) : name;
    };
    return typeRows.map(typeRow => {
      const fields = fieldRows
        .filter(field => field.setTypeId === typeRow.id)
        .map(
          (field): SetTypeFieldDef => ({
            id: field.id,
            setTypeId: field.setTypeId,
            name: resolveFieldName(field.id, field.name),
            dataType: field.dataType,
            unit: field.unit,
            position: field.position,
            config: field.config,
          }),
        );
      return {
        id: typeRow.id,
        name: resolveTypeName(typeRow.id, typeRow.name),
        icon: typeRow.icon,
        color:
          builtInSetTypeColor(typeRow.id) ?? deriveSetTypeColor(typeRow.id),
        isBuiltIn: typeRow.isBuiltIn,
        position: typeRow.position,
        defaultRestSeconds: typeRow.defaultRestSeconds,
        progressionGoal: normalizeProgressionGoal(
          typeRow.progressionGoal,
          fields,
        ),
        fields,
      };
    });
  }, [typeRows, fieldRows, t]);

  const byId = useMemo(
    () => new Map(items.map(item => [item.id, item] as const)),
    [items],
  );
  const options = useMemo(
    () => items.map(item => ({ value: item.id, label: item.name })),
    [items],
  );

  return { items, byId, options };
}
