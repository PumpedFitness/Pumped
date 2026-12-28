import { WheelSheet, buildValues, nearestIndex } from './WheelSheet';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { WheelPicker } from './WheelPicker';

export type OptionalWheelPickerConfig = {
  title: string;
  description: string;
  minValue: number;
  maxValue: number;
  step: number;
  defaultValue: number;
  formatValue: (value: number) => string;
  values?: number[];
};

type OptionalWheelPickerSheetProps = {
  visible: boolean;
  value: number | null;
  config: OptionalWheelPickerConfig;
  onClose: () => void;
  onChange: (value: number | null) => void;
};

export function OptionalWheelPickerSheet({
  visible,
  value,
  config,
  onClose,
  onChange,
}: OptionalWheelPickerSheetProps) {
  const values = useMemo(() => buildValues(config), [config]);
  const items = useMemo(() => values.map(config.formatValue), [values, config]);

  // Resolve the opening value before the wheel mounts, including when a
  // one-item placeholder is replaced with the real field in the same render.
  const [pick, setPick] = useState<number | null>(null);
  if (!visible && pick !== null) setPick(null);
  const selectedIndex =
    pick ?? nearestIndex(values, value ?? config.defaultValue);

  const selectedValue = values[selectedIndex] ?? config.defaultValue;

  return (
    <WheelSheet
      visible={visible}
      title={config.title}
      description={config.description}
      preview={config.formatValue(selectedValue)}
      onClose={onClose}
      onClear={() => onChange(null)}
      onApply={() => onChange(selectedValue)}
    >
      <View className="mt-4 items-center">
        <WheelPicker
          items={items}
          selectedIndex={selectedIndex}
          onChange={setPick}
          width={180}
        />
      </View>
    </WheelSheet>
  );
}
