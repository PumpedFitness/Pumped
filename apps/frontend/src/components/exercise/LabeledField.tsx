import { Text, View } from 'react-native';
import { TextArea } from 'heroui-native';

type LabeledFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
};

export function LabeledField({
  label,
  value,
  onChangeText,
  placeholder,
}: LabeledFieldProps) {
  return (
    <View className="gap-1">
      <Text className="t-caption px-1">{label}</Text>
      <TextArea
        accessibilityLabel={label}
        className="min-h-[96px] rounded-[18px] border-border-hairline bg-surface-card px-4 py-3 text-foreground"
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}
