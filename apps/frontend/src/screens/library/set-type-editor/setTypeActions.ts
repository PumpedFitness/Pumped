import type { TFunction } from 'i18next';
import type { IconName } from '@pumped/ui/icons/ClayIcon';
import { confirmUsageDelete } from '@/components/feedback/confirmUsageDelete';
import type { SetTypeLibrary } from '@/hooks/sets/useSetTypeLibrary';
import { normalizeProgressionGoal } from '@/domain/sets/progressionGoals';
import type { UsageInfo } from '@/data/local/usageModel';
import type { ProgressionGoal, SetTypeWithFields } from '@/types/setType';
import type { DraftField } from './draft';
// Warns first when workouts still have sets of this type — those sets are left
// with a set type that no longer exists.
export function requestDelete(
  t: TFunction,
  library: SetTypeLibrary,
  setType: SetTypeWithFields,
  usage: UsageInfo | undefined,
  onDeleted: () => void,
): void {
  void confirmUsageDelete(
    t,
    {
      kind: 'setType',
      name: setType.name,
      usage,
      fallbackBody: t('setTypeEditor.deleteAlertBody'),
    },
    () => {
      library.deleteSetType(setType.id);
      onDeleted();
    },
  );
}

// Persists the draft, preserving field ids so existing sets keep their values.
export function persistDraft(
  library: SetTypeLibrary,
  existingId: string | undefined,
  existing: { fields: { id: string }[] } | undefined,
  name: string,
  icon: IconName | null,
  fields: DraftField[],
  progressionGoal: ProgressionGoal,
  defaultRestSeconds: number | null,
): void {
  const progressionFields = fields.map(field => ({
    ...field,
    id: field.id ?? field.key,
  }));
  const safeGoal = normalizeProgressionGoal(progressionGoal, progressionFields);
  let typeId = existingId;
  if (typeId) {
    library.updateSetType(typeId, {
      name: name.trim(),
      icon,
      progressionGoal: safeGoal,
      defaultRestSeconds,
    });
    const keptIds = new Set(fields.filter(f => f.id).map(f => f.id));
    (existing?.fields ?? []).forEach(field => {
      if (!keptIds.has(field.id)) {
        library.removeField(field.id);
      }
    });
  } else {
    typeId = library.createSetType(
      name.trim(),
      icon,
      safeGoal,
      defaultRestSeconds,
    );
  }

  const orderedIds = fields.map(field => {
    const input = {
      name: field.name,
      dataType: field.dataType,
      unit: field.unit,
      config: field.config,
    };
    if (field.id) {
      library.updateField(field.id, input);
      return field.id;
    }
    return library.addField(typeId, input);
  });
  library.reorderFields(orderedIds);
}
