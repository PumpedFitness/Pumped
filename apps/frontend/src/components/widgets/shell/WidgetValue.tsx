import { Text, View } from 'react-native';

type WidgetValueProps = { value: string; unit: string; inverted?: boolean };

// Reserve room for the unit even when a value has more digits than usual.
export function WidgetValue({
  value,
  unit,
  inverted = false,
}: WidgetValueProps) {
  return (
    <View className="flex-row items-baseline">
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        className={`shrink text-[30px] font-[800] tracking-[-0.9px] ${
          inverted ? 'text-cream' : 'text-foreground'
        }`}
      >
        {value}
      </Text>
      {unit ? (
        <Text
          className={`ml-[3px] text-[13px] font-[600] ${
            inverted ? 'text-cream-dim' : 'text-muted'
          }`}
        >
          {unit}
        </Text>
      ) : null}
    </View>
  );
}
