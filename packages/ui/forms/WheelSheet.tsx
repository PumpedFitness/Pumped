import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheet, Button } from 'heroui-native';
import { AppBottomSheet } from './AppBottomSheet';
import type { OptionalWheelPickerConfig } from './OptionalWheelPickerSheet';
export function buildValues(config: OptionalWheelPickerConfig): number[] {
  if (config.values) {
    return config.values;
  }
  const { minValue, maxValue, step } = config;
  const values: number[] = [];
  // Accumulate via the step count to avoid floating point drift on
  // fractional steps (e.g. RPE 0.5 increments).
  const count = Math.round((maxValue - minValue) / step);
  for (let i = 0; i <= count; i++) {
    values.push(Math.round((minValue + i * step) * 1000) / 1000);
  }
  return values;
}

export function nearestIndex(values: number[], target: number): number {
  let bestIndex = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < values.length; i++) {
    const distance = Math.abs(values[i] - target);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }
  return bestIndex;
}

type WheelSheetProps = {
  visible: boolean;
  title: string;
  description: string;
  preview: string;
  onClear: () => void;
  onApply: () => void;
  onClose: () => void;
  children: ReactNode;
};
export function WheelSheet({
  visible,
  title,
  description,
  preview,
  onClear,
  onApply,
  onClose,
  children,
}: WheelSheetProps) {
  const { t } = useTranslation();
  return (
    <AppBottomSheet open={visible} onClose={onClose}>
      <BottomSheet.Overlay />
      <AppBottomSheet.Content backgroundClassName="bg-background">
        <View className="items-center">
          <BottomSheet.Title className="text-[21px] font-bold text-foreground">
            {title}
          </BottomSheet.Title>
          <BottomSheet.Description className="mt-1 text-center text-[13px] text-muted">
            {description}
          </BottomSheet.Description>
        </View>

        <Text className="mt-4 text-center text-[34px] font-bold tabular-nums text-foreground">
          {preview}
        </Text>

        {children}
        <View className="mt-6 flex-row gap-2">
          <Button
            className="h-13 flex-1 rounded-full"
            variant="ghost"
            feedbackVariant="scale"
            onPress={() => {
              onClear();
              onClose();
            }}
          >
            <Button.Label>{t('common.clear')}</Button.Label>
          </Button>
          <Button
            className="h-13 flex-1 rounded-full bg-accent"
            feedbackVariant="scale"
            onPress={() => {
              onApply();
              onClose();
            }}
          >
            <Button.Label className="font-bold text-accent-foreground">
              {t('common.apply')}
            </Button.Label>
          </Button>
        </View>
      </AppBottomSheet.Content>
    </AppBottomSheet>
  );
}
