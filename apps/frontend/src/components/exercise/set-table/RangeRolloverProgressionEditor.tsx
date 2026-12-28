import { ProgressionNumberInputRow } from '@/components/exercise/set-table/ProgressionNumberInputRow';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  rangeRolloverRangeField,
  rangeRolloverTargetField,
  rangeRolloverTargetFields,
} from '@/data/local/sets/progressionGoals';
import type { ProgressionGoal, SetTypeFieldDef } from '@/types/setType';

type RangeProgression = {
  fields: SetTypeFieldDef[];
};

function decimalsForField(
  field: { config: { decimals?: number } } | undefined,
): number {
  return Math.max(0, field?.config.decimals ?? 0);
}

function normalizeRangeRolloverGoalForFields(
  goal: Extract<ProgressionGoal, { kind: 'rangeRollover' }>,
  progression: RangeProgression,
): Extract<ProgressionGoal, { kind: 'rangeRollover' }> {
  const rangeField = rangeRolloverRangeField(progression.fields, goal);
  const targetField = rangeRolloverTargetField(progression.fields, {
    ...goal,
    rangeFieldId: rangeField?.id,
  });
  return {
    ...goal,
    rangeFieldId: rangeField?.id,
    targetFieldId: targetField?.id,
  };
}

type RangeRolloverProgressionEditorProps = {
  goal: Extract<ProgressionGoal, { kind: 'rangeRollover' }>;
  progression: RangeProgression;
  surface?: 'card' | 'sunk';
  onChange: (goal: ProgressionGoal) => void;
};

export function RangeRolloverProgressionEditor({
  goal,
  progression,
  surface = 'sunk',
  onChange,
}: RangeRolloverProgressionEditorProps) {
  const { t } = useTranslation();
  const rangeField = rangeRolloverRangeField(progression.fields, goal);
  const targetField = rangeRolloverTargetField(progression.fields, goal);
  const targetFields = rangeRolloverTargetFields(
    progression.fields,
    rangeField?.id,
  );
  const updateGoal = (
    nextGoal: Extract<ProgressionGoal, { kind: 'rangeRollover' }>,
  ) => onChange(normalizeRangeRolloverGoalForFields(nextGoal, progression));
  const updateRange = (fieldId: string) => {
    updateGoal({
      ...goal,
      rangeFieldId: fieldId,
      targetFieldId: rangeRolloverTargetFields(progression.fields, fieldId)[0]
        ?.id,
    });
  };

  return (
    <View
      className={`gap-3 rounded-[16px] p-3 ${
        surface === 'card' ? 'bg-surface-card' : 'bg-surface-sunk'
      }`}
    >
      <FieldChoices
        label={t('setTypeEditor.progression.rangeField')}
        fields={progression.fields}
        selectedId={rangeField?.id}
        onSelect={updateRange}
      />
      <FieldChoices
        label={t('setTypeEditor.progression.targetField')}
        fields={targetFields}
        selectedId={targetField?.id}
        onSelect={fieldId => updateGoal({ ...goal, targetFieldId: fieldId })}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <ProgressionNumberInputRow
            label={t('setTypeEditor.progression.rangeMin')}
            value={goal.rangeMin}
            decimals={decimalsForField(rangeField)}
            onChange={value =>
              updateGoal({ ...goal, rangeMin: Math.min(value, goal.rangeMax) })
            }
          />
        </View>
        <View className="flex-1">
          <ProgressionNumberInputRow
            label={t('setTypeEditor.progression.rangeMax')}
            value={goal.rangeMax}
            decimals={decimalsForField(rangeField)}
            onChange={value =>
              updateGoal({ ...goal, rangeMax: Math.max(value, goal.rangeMin) })
            }
          />
        </View>
      </View>
      <ProgressionNumberInputRow
        label={t('setTypeEditor.progression.rangeIncrease')}
        value={goal.rangeIncrement}
        decimals={decimalsForField(rangeField)}
        onChange={value => updateGoal({ ...goal, rangeIncrement: value })}
      />
      <ProgressionNumberInputRow
        label={t('setTypeEditor.progression.targetIncrease')}
        value={goal.targetIncrement}
        decimals={decimalsForField(targetField)}
        onChange={value => updateGoal({ ...goal, targetIncrement: value })}
        suffix={targetField?.unit === 'seconds' ? 's' : undefined}
      />
    </View>
  );
}

type FieldChoicesProps = {
  label: string;
  fields: { id: string; name: string }[];
  selectedId: string | undefined;
  onSelect: (fieldId: string) => void;
};

function FieldChoices({
  label,
  fields,
  selectedId,
  onSelect,
}: FieldChoicesProps) {
  return (
    <View className="gap-1.5">
      <Text className="t-caption text-muted">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {fields.map(field => {
          const selected = selectedId === field.id;
          return (
            <Pressable
              key={field.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              className={`min-h-9 justify-center rounded-full border px-3 ${
                selected
                  ? 'border-accent bg-accent-soft'
                  : 'border-border-soft bg-background'
              }`}
              onPress={() => onSelect(field.id)}
            >
              <Text
                className={`text-[13px] font-semibold ${
                  selected ? 'text-accent' : 'text-foreground'
                }`}
              >
                {field.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
