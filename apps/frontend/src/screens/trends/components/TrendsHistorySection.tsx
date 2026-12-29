import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { WorkoutHistoryItem } from '@/domain/workouts/historyItem';
import { WorkoutHistoryList } from '@/features/workout-history/WorkoutHistoryList';

type TrendsHistorySectionProps = {
  workouts: WorkoutHistoryItem[];
  onWorkoutPress: (workoutId: string) => void;
  onWorkoutDelete: (workoutId: string) => void;
};

export function TrendsHistorySection({
  workouts,
  onWorkoutPress,
  onWorkoutDelete,
}: TrendsHistorySectionProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-[14px]">
      <Text className="text-[20px] font-[800] leading-none tracking-[-0.2px] text-foreground">
        {t('trends.history.title')}
      </Text>

      <WorkoutHistoryList
        workouts={workouts}
        hasSearchQuery={false}
        onWorkoutPress={onWorkoutPress}
        onWorkoutDelete={onWorkoutDelete}
      />
    </View>
  );
}
