import { getNumberValue } from '@/domain/sets/fieldValues';
import {
  percentageWeightField,
  type WeightUnit,
} from '@/domain/sets/progressionGoals';
import type { ProgressionGoal, SetTypeFieldDef } from '@/types/setType';
import type { PerformedSet } from '@/types/workout';
import { estimateOneRepMax } from '@/utils/estimateOneRepMax';
import { formatWeight } from '@/utils/units';
import type { ProgressionSuggestedSet } from '@/domain/progression/progressionSuggestionTypes';

function loggedWeightAndReps(set: PerformedSet, fields: SetTypeFieldDef[]) {
  const weightId =
    set.fieldDefinitions.find(field => field.unit === 'amount')?.fieldId ??
    percentageWeightField(fields)?.id;
  const repsId =
    set.fieldDefinitions.find(
      field => field.fieldId.endsWith(':reps') || /^reps$/i.test(field.name),
    )?.fieldId ??
    fields.find(
      field =>
        field.unit === null &&
        field.dataType === 'number' &&
        !/rpe/i.test(field.name),
    )?.id;
  return {
    weight: weightId ? getNumberValue(set.fieldValues, weightId) : null,
    reps: repsId ? getNumberValue(set.fieldValues, repsId) : null,
  };
}

function percentageReference(
  goal: Extract<ProgressionGoal, { kind: 'percentage' }>,
  performed: PerformedSet[],
  fieldsBySetType: Map<string, SetTypeFieldDef[]>,
): number | undefined {
  const candidates = performed.flatMap(set => {
    if (set.setType === 'WARMUP') return [];
    const { weight, reps } = loggedWeightAndReps(
      set,
      fieldsBySetType.get(set.setType) ?? [],
    );
    if (weight == null || weight <= 0 || !Number.isFinite(weight)) return [];
    if (goal.basis === 'lastSet') return [weight];
    if (reps == null || reps <= 0 || !Number.isFinite(reps)) return [];
    return [estimateOneRepMax(weight, reps)];
  });
  return goal.basis === 'lastSet'
    ? candidates.at(-1)
    : candidates.length
    ? Math.max(...candidates)
    : undefined;
}

export function suggestPercentageWeight(
  goal: Extract<ProgressionGoal, { kind: 'percentage' }>,
  currentFields: SetTypeFieldDef[],
  performed: PerformedSet[],
  fieldsBySetType: Map<string, SetTypeFieldDef[]>,
  weightUnit: WeightUnit,
): ProgressionSuggestedSet | null {
  const field = percentageWeightField(currentFields);
  const reference = percentageReference(goal, performed, fieldsBySetType);
  if (!field || reference === undefined) return null;

  const factor = 10 ** (field.config.decimals ?? 2);
  const weightKg =
    Math.round(((reference * goal.percent) / 100) * factor) / factor;
  const displayValue = formatWeight(weightKg, weightUnit);
  return {
    fieldSuggestions: [{ fieldId: field.id, value: weightKg, displayValue }],
    weightKg,
    displayText: displayValue,
  };
}
