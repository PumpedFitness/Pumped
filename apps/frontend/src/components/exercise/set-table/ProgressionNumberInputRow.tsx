import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Input } from 'heroui-native';
import { formatNumber } from '@/data/local/sets/progressionGoals';
function parseInputNumber(text: string, fallback: number): number {
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? value : fallback;
}

function parseInputText(text: string, allowDecimal: boolean): string {
  const normalizedText = text.replaceAll(',', '.');
  const numericText = normalizedText.replace(/[^\d.]/g, '');
  if (!allowDecimal) {
    return numericText.replaceAll('.', '');
  }
  const firstSeparator = numericText.indexOf('.');

  if (firstSeparator === -1) {
    return numericText;
  }

  return (
    numericText.slice(0, firstSeparator + 1) +
    numericText.slice(firstSeparator + 1).replaceAll('.', '')
  );
}

function roundToDecimals(value: number, decimals: number): number {
  if (decimals === 0) {
    return Math.round(value);
  }
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

type ProgressionNumberInputRowProps = {
  label: string;
  value: number;
  decimals: number;
  onChange: (value: number) => void;
  suffix?: string;
};

export function ProgressionNumberInputRow({
  label,
  value,
  decimals,
  onChange,
  suffix,
}: ProgressionNumberInputRowProps) {
  const [text, setText] = useState(formatNumber(value));
  const localValueRef = useRef(value);
  const allowDecimal = decimals > 0;

  useEffect(() => {
    const normalizedValue = roundToDecimals(value, decimals);
    if (normalizedValue !== localValueRef.current) {
      localValueRef.current = normalizedValue;
      setText(formatNumber(normalizedValue));
    }
  }, [decimals, value]);

  const updateValue = (input: string, format: boolean) => {
    const parsed = roundToDecimals(
      parseInputNumber(input, localValueRef.current),
      decimals,
    );
    localValueRef.current = parsed;
    onChange(parsed);
    if (format) {
      setText(formatNumber(parsed));
    }
  };

  return (
    <View className="gap-1.5">
      <Text className="t-caption text-muted">{label}</Text>
      <View className="flex-row items-center gap-2">
        <Input
          className="h-[46px] flex-1 rounded-[14px] border-border-hairline bg-surface-sunk px-3 text-foreground"
          keyboardType={allowDecimal ? 'decimal-pad' : 'number-pad'}
          value={text}
          onChangeText={uiText => {
            const nextText = parseInputText(uiText, allowDecimal);
            setText(nextText);
            if (nextText.trim()) {
              updateValue(nextText, false);
            }
          }}
          onEndEditing={event => {
            updateValue(
              parseInputText(event.nativeEvent.text, allowDecimal),
              true,
            );
          }}
        />
        {suffix ? <Text className="t-caption text-muted">{suffix}</Text> : null}
      </View>
    </View>
  );
}
