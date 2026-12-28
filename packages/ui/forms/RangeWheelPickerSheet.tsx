import { WheelSheet, buildValues, nearestIndex } from './WheelSheet';
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { OptionalWheelPickerConfig } from './OptionalWheelPickerSheet';
import { WheelPicker } from './WheelPicker';

/** Min–max span for a `range` field's target (e.g. reps 8–12). Structurally
 *  matches the app's domain `SetFieldRange`, kept local so the design-system
 *  package stays free of app data-model imports. */
type SetFieldRange = {
  min: number | null;
  max: number | null;
};

type RangeWheelPickerSheetProps = {
  visible: boolean;
  value: SetFieldRange | null;
  config: OptionalWheelPickerConfig;
  onClose: () => void;
  onChange: (value: SetFieldRange | null) => void;
};

export function RangeWheelPickerSheet({
  visible,
  value,
  config,
  onClose,
  onChange,
}: RangeWheelPickerSheetProps) {
  const { t } = useTranslation();
  const values = useMemo(() => buildValues(config), [config]);
  const items = useMemo(() => values.map(config.formatValue), [values, config]);

  const [minIndex, setMinIndex] = useState(() =>
    nearestIndex(values, value?.min ?? config.defaultValue),
  );
  const [maxIndex, setMaxIndex] = useState(() =>
    nearestIndex(values, value?.max ?? config.defaultValue),
  );

  useEffect(() => {
    if (visible) {
      setMinIndex(nearestIndex(values, value?.min ?? config.defaultValue));
      setMaxIndex(nearestIndex(values, value?.max ?? config.defaultValue));
    }
  }, [config.defaultValue, value, values, visible]);

  const minValue = values[minIndex] ?? config.defaultValue;
  const maxValue = values[maxIndex] ?? config.defaultValue;
  // Keep max ≥ min so the span is always valid.
  const orderedMin = Math.min(minValue, maxValue);
  const orderedMax = Math.max(minValue, maxValue);

  return (
    <WheelSheet
      visible={visible}
      title={config.title}
      description={t('setTable.wheel.rangeDescription')}
      preview={
        config.formatValue(orderedMin) + ' – ' + config.formatValue(orderedMax)
      }
      onClose={onClose}
      onClear={() => onChange(null)}
      onApply={() => onChange({ min: orderedMin, max: orderedMax })}
    >
      <View className="mt-4 flex-row items-center justify-center gap-4">
        <View className="items-center">
          <Text className="t-caption mb-1">{t('setTable.wheel.min')}</Text>
          <WheelPicker
            items={items}
            selectedIndex={minIndex}
            onChange={setMinIndex}
            width={140}
          />
        </View>
        <View className="items-center">
          <Text className="t-caption mb-1">{t('setTable.wheel.max')}</Text>
          <WheelPicker
            items={items}
            selectedIndex={maxIndex}
            onChange={setMaxIndex}
            width={140}
          />
        </View>
      </View>
    </WheelSheet>
  );
}
