import type { WeightUnit } from '@/data/local/schema/userProfile';
import { weightAndReps } from '@/data/local/sets/fieldValues';
import { historicalFieldsForSet } from '@/data/local/sets/fieldValueSnapshots';
import { displayWeight } from '@/utils/units';
import type {
  ReadOnlyExerciseSet,
  ReadOnlyExerciseSetTableProps,
} from '@/components/exercise/set-table/exerciseSetTableModel';
import type { SetTypeFieldDef } from '@/types/setType';

type ExerciseStats = {
  sets: number;
  volumeKg: number;
  topWeightKg: number | null;
};

function historicalFields(
  set: ReadOnlyExerciseSet,
  setTypesById: ReadOnlyExerciseSetTableProps['setTypesById'],
): SetTypeFieldDef[] {
  const type = setTypesById.get(set.setType);
  return historicalFieldsForSet(
    type?.fields ?? [],
    set.setType,
    set.fieldValues,
    set.fieldDefinitions ?? [],
  );
}

function resolveHistoricalSetWeightReps(
  set: ReadOnlyExerciseSet,
  setTypesById: ReadOnlyExerciseSetTableProps['setTypesById'],
): { weight: number | null; reps: number } {
  const fields = historicalFields(set, setTypesById);
  return weightAndReps(fields, set.fieldValues);
}

export function buildExerciseStats(
  sets: ReadOnlyExerciseSet[],
  setTypesById: ReadOnlyExerciseSetTableProps['setTypesById'],
): ExerciseStats {
  return sets.reduce<ExerciseStats>(
    (stats, set) => {
      const { weight, reps } = resolveHistoricalSetWeightReps(
        set,
        setTypesById,
      );
      const weightKg = weight ?? 0;
      const volumeKg = weight !== null ? weight * reps : 0;

      return {
        sets: stats.sets + 1,
        volumeKg: stats.volumeKg + volumeKg,
        topWeightKg:
          weightKg > 0
            ? Math.max(stats.topWeightKg ?? 0, weightKg)
            : stats.topWeightKg,
      };
    },
    { sets: 0, volumeKg: 0, topWeightKg: null },
  );
}

export function formatVolume(volumeKg: number, weightUnit: WeightUnit): string {
  const value = displayWeight(volumeKg, weightUnit);
  return `${Math.round(value).toLocaleString()} ${weightUnit}`;
}
