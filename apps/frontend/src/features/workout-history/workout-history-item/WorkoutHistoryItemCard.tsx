import { WorkoutStat } from '@/components/workout/WorkoutStat';
import { useAppSettingsStore } from '@/stores/appSettingsStore';
import { formatVolume } from '@/components/exercise/exerciseStats';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { WorkoutHistoryItem } from '@/domain/workouts/historyItem';
import { colors } from '@pumped/ui/theme/tokens';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { WorkoutMuscleAvatar } from '@/components/workout/WorkoutMuscleAvatar';

type WorkoutHistoryItemCardProps = {
  workout: WorkoutHistoryItem;
  onPress: () => void;
};
export function WorkoutHistoryItemCard({
  workout,
  onPress,
}: WorkoutHistoryItemCardProps) {
  const { t, i18n } = useTranslation();
  const date = new Date(workout.startedAt).toLocaleDateString(i18n.language, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const weightUnit = useAppSettingsStore(state => state.weightUnit);
  const volume = formatVolume(workout.totalVolumeKg, weightUnit);
  const time = new Date(workout.startedAt).toLocaleTimeString(i18n.language, {
    hour: 'numeric',
    minute: '2-digit',
  });
  const heartRate =
    workout.averageHeartRate === null
      ? '—'
      : Math.round(workout.averageHeartRate).toLocaleString(i18n.language);
  const stats = [
    {
      icon: 'clock',
      value: t('common.minutesShort', { count: workout.durationMinutes }),
    },
    { icon: 'check', value: t('common.set', { count: workout.sets.length }) },
    { icon: 'dumbbell', value: volume },
  ] as const;
  return (
    <Pressable
      testID={`history-workout-${workout.id}`}
      accessibilityRole="button"
      accessibilityLabel={[
        t('history.item.viewA11y', { name: workout.name }),
        date,
        time,
        t('history.item.records', { count: workout.recordCount }),
        ...stats.map(stat => stat.value),
        t('history.item.averageHeartRate'),
        heartRate,
      ].join(', ')}
      className="gap-3 rounded-[24px] bg-surface-card p-3 active:bg-surface-sunk"
      onPress={onPress}
    >
      <View className="flex-row items-center gap-2.5">
        <WorkoutMuscleAvatar
          picture={workout.picture}
          volume={workout.sets.map(set => ({
            exerciseId: set.exerciseId,
            sets: 1,
          }))}
          icon={workout.icon}
          color={workout.color}
          size={36}
          radius={12}
        />
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <Text
              className="shrink text-[16px] font-bold text-foreground"
              numberOfLines={2}
            >
              {workout.name}
            </Text>
            {workout.recordCount > 0 ? (
              <View
                testID={`workout-records-${workout.id}`}
                className="flex-row items-center gap-1 rounded-full bg-accent-soft px-1.5 py-0.5"
              >
                <ClayIcon name="crown" size={14} color={colors.accentPress} />
                <Text className="text-[11px] font-bold text-accent">
                  {workout.recordCount}
                </Text>
              </View>
            ) : null}
          </View>
          <Text className="text-[12px] font-medium text-muted">
            {date} · {time}
          </Text>
        </View>
        <View className="flex-row items-center gap-1 self-start pt-0.5">
          <ClayIcon name="heart" size={14} color={colors.accent} />
          <Text
            testID={`history-heart-rate-${workout.id}`}
            className="text-[12px] font-semibold tabular-nums text-muted"
          >
            {heartRate} {t('completedWorkout.heartRate.bpm')}
          </Text>
        </View>
      </View>
      <View className="flex-row flex-wrap items-center justify-between gap-1">
        {stats.map(({ icon, value }) => (
          <WorkoutStat
            key={icon}
            icon={icon}
            value={value}
            testID={
              icon === 'dumbbell' ? `history-volume-${workout.id}` : undefined
            }
            label={
              icon === 'clock'
                ? t('completedWorkout.stats.duration')
                : icon === 'check'
                ? t('completedWorkout.stats.sets')
                : t('completedWorkout.stats.volume')
            }
          />
        ))}
      </View>
      <View className="flex-row gap-0.5 overflow-hidden">
        {workout.sets.map(set => (
          <View key={set.id} className="h-1 flex-1 rounded-full bg-sage" />
        ))}
      </View>
    </Pressable>
  );
}
