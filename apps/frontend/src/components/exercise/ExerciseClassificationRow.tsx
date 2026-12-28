import { Pressable, Text } from 'react-native';
import { colors } from '@pumped/ui/theme/tokens';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';

type ExerciseClassificationRowProps = {
  icon: 'dumbbell' | 'user';
  label: string;
  value: string | undefined;
  placeholder: string;
  onPress: () => void;
};

export function ExerciseClassificationRow({
  icon,
  label,
  value,
  placeholder,
  onPress,
}: ExerciseClassificationRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: value ?? placeholder }}
      onPress={onPress}
      className="min-h-14 flex-row items-center gap-2.5 px-4 py-3 active:bg-surface-sunk"
    >
      <ClayIcon name={icon} size={19} color={colors.ink2} />
      <Text className="t-label shrink">{label}</Text>
      <Text
        className={`t-caption ml-auto max-w-[48%] shrink text-right ${
          value ? 'text-foreground' : 'text-muted'
        }`}
        numberOfLines={2}
      >
        {value ?? placeholder}
      </Text>
      <ClayIcon name="chevron" size={16} color={colors.muted} />
    </Pressable>
  );
}
