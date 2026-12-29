import { Pressable, Text, View } from 'react-native';
import type { WorkoutHistoryItem } from '@/domain/workouts/historyItem';
import { useTranslation } from 'react-i18next';

import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';

type CompletedWorkoutHeaderProps = {
  onBack: () => void;
  onOptions: () => void;
  workout: WorkoutHistoryItem | null;
};

export function CompletedWorkoutHeader({
  onBack,
  onOptions,
  workout,
}: CompletedWorkoutHeaderProps) {
  const { t, i18n } = useTranslation();
  const date =
    workout &&
    new Date(workout.startedAt).toLocaleString(i18n.language, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  const button =
    'h-11 w-11 items-center justify-center rounded-full border border-border-hairline bg-surface-card active:bg-surface-sunk';
  return (
    <View
      testID="completed-workout-header"
      className="flex-row items-center gap-2 px-4 py-2"
    >
      <Pressable
        testID="completed-workout-header-back"
        accessibilityRole="button"
        accessibilityLabel={t('completedWorkout.backA11y')}
        className={button}
        onPress={onBack}
      >
        <ClayIcon name="back" size={20} color={colors.ink} />
      </Pressable>
      <View className="flex-1 items-center">
        <Text
          accessibilityRole="header"
          className="t-title text-center"
          numberOfLines={2}
        >
          {workout?.name ?? t('completedWorkout.title')}
        </Text>
        {date ? <Text className="t-caption text-center">{date}</Text> : null}
      </View>
      {workout ? (
        <Pressable
          testID="completed-workout-options"
          accessibilityRole="button"
          accessibilityLabel={t('completedWorkout.optionsA11y')}
          className={button}
          onPress={onOptions}
        >
          <ClayIcon name="more" size={18} color={colors.ink} />
        </Pressable>
      ) : (
        <View className="w-11" />
      )}
    </View>
  );
}
