import { useCallback } from 'react';
import { randomUUID } from 'expo-crypto';
import type { SetFieldDataType, SetFieldUnit } from '@/types/enums';
import { useRepository } from '@/data/local/useRepository';
import { setTypeFields, setTypes } from '@/data/local/schema';
import type { ProgressionGoal, SetTypeFieldConfig } from '@/types/setType';
import { useSetTypes } from './useSetTypes';
type NewSetTypeFieldInput = {
  name: string;
  dataType: SetFieldDataType;
  unit?: SetFieldUnit | null;
  config?: SetTypeFieldConfig;
};

type SetTypeFieldPatch = {
  name?: string;
  dataType?: SetFieldDataType;
  unit?: SetFieldUnit | null;
  config?: SetTypeFieldConfig;
};

export type SetTypeLibrary = ReturnType<typeof useSetTypes> & {
  createSetType: (
    name: string,
    icon?: string | null,
    progressionGoal?: ProgressionGoal,
    defaultRestSeconds?: number | null,
  ) => string;
  updateSetType: (
    id: string,
    patch: {
      name?: string;
      icon?: string | null;
      progressionGoal?: ProgressionGoal;
      defaultRestSeconds?: number | null;
    },
  ) => void;
  deleteSetType: (id: string) => void;
  addField: (setTypeId: string, field: NewSetTypeFieldInput) => string;
  updateField: (fieldId: string, patch: SetTypeFieldPatch) => void;
  removeField: (fieldId: string) => void;
  reorderFields: (orderedFieldIds: string[]) => void;
};

// The user-configurable set-type library, with each type's ordered fields.
// Built-in type/field labels resolve via i18n; user-created use the stored name.
export function useSetTypeLibrary(): SetTypeLibrary {
  const catalog = useSetTypes();
  const typeRepo = useRepository(setTypes);
  const fieldRepo = useRepository(setTypeFields);
  const createSetType = useCallback(
    (
      name: string,
      icon: string | null = null,
      progressionGoal: ProgressionGoal = { kind: 'none' },
      defaultRestSeconds: number | null = null,
    ) => {
      const id = randomUUID();
      typeRepo.create({
        id,
        name,
        icon,
        isBuiltIn: false,
        position: catalog.items.length,
        defaultRestSeconds,
        progressionGoal,
        createdAt: Date.now(),
      });
      return id;
    },
    [typeRepo, catalog.items.length],
  );

  const updateSetType = useCallback(
    (
      id: string,
      patch: {
        name?: string;
        icon?: string | null;
        progressionGoal?: ProgressionGoal;
        defaultRestSeconds?: number | null;
      },
    ) => typeRepo.update(id, patch),
    [typeRepo],
  );

  const deleteSetType = useCallback(
    (id: string) => {
      typeRepo.deleteById(id);
      // Fields cascade in SQLite; nudge field readers to re-query.
      fieldRepo.refresh();
    },
    [typeRepo, fieldRepo],
  );

  const addField = useCallback(
    (setTypeId: string, field: NewSetTypeFieldInput) => {
      const id = randomUUID();
      const siblingCount = catalog.byId.get(setTypeId)?.fields.length ?? 0;
      fieldRepo.create({
        id,
        setTypeId,
        name: field.name,
        dataType: field.dataType,
        unit: field.unit ?? null,
        position: siblingCount,
        config: field.config ?? {},
        createdAt: Date.now(),
      });
      return id;
    },
    [fieldRepo, catalog.byId],
  );

  const updateField = useCallback(
    (fieldId: string, patch: SetTypeFieldPatch) =>
      fieldRepo.update(fieldId, patch),
    [fieldRepo],
  );

  const removeField = useCallback(
    (fieldId: string) => fieldRepo.deleteById(fieldId),
    [fieldRepo],
  );

  const reorderFields = useCallback(
    (orderedFieldIds: string[]) =>
      orderedFieldIds.forEach((fieldId, position) =>
        fieldRepo.update(fieldId, { position }),
      ),
    [fieldRepo],
  );

  return {
    ...catalog,
    createSetType,
    updateSetType,
    deleteSetType,
    addField,
    updateField,
    removeField,
    reorderFields,
  };
}
