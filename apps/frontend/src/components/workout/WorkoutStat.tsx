import { Text, View } from 'react-native';
import { ClayIcon, type IconName } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
type WorkoutStatProps = {
  icon: IconName;
  value: string;
  label: string;
  testID?: string;
};

export function WorkoutStat({ icon, value, label, testID }: WorkoutStatProps) {
  return (
    <View
      accessible
      accessibilityLabel={label + ' ' + value}
      className="flex-row items-center gap-1"
    >
      <ClayIcon name={icon} size={16} color={colors.accent} />
      <Text
        testID={testID}
        className="text-[16px] font-bold tabular-nums text-accent"
      >
        {value}
      </Text>
    </View>
  );
}
