import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from 'heroui-native';
import type { TodayWorkout } from '@/domain/schedules/todayWorkout';
import { colors } from '@pumped/ui/theme/tokens';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';

type ScheduleTodayHeaderProps = {
  state: TodayWorkout;
  scheduleName: string | null;
  onPress: () => void;
};
type ScheduleTodayActionsProps = {
  state: TodayWorkout;
  onStart: () => void;
  onSkip: () => void;
  onStartAnyway: () => void;
  onViewWorkout: (workoutId: string) => void;
};

export function ScheduleTodayHeader({
  state,
  scheduleName,
  onPress,
}: ScheduleTodayHeaderProps) {
  const { t } = useTranslation();

  if (state.kind === 'no-schedule')
    return (
      <View className="gap-1">
        <Text className="t-heading">{t('schedule.today.noneTitle')}</Text>
        <Text className="t-caption text-muted">
          {t('schedule.today.noneBody')}
        </Text>
      </View>
    );
  return (
    <Pressable
      testID="active-program"
      onPress={onPress}
      accessibilityRole="button"
      className="flex-1 gap-1 active:opacity-60"
      hitSlop={5}
    >
      <Text className="t-eyebrow text-muted">
        {t('schedule.today.eyebrow')}
      </Text>
      <Text className="text-[15px] font-bold text-foreground" numberOfLines={1}>
        {scheduleName}
      </Text>
    </Pressable>
  );
}

export function ScheduleTodayActions({
  state,
  onStart,
  onSkip,
  onStartAnyway,
  onViewWorkout,
}: ScheduleTodayActionsProps) {
  const { t } = useTranslation();
  if (state.kind === 'no-schedule') return null;
  if (state.kind === 'done')
    return (
      <Pressable
        accessibilityRole="button"
        className="flex-row items-center gap-2"
        onPress={() => onViewWorkout(state.workout.id)}
      >
        <ClayIcon name="check" size={16} color={colors.ink} />
        <Text className="t-caption flex-1" numberOfLines={1}>
          {t('schedule.today.completedEyebrow')} · {state.workout.name}
        </Text>
        <ClayIcon name="chevron" size={14} color={colors.muted} />
      </Pressable>
    );
  if (state.kind === 'rest')
    return (
      <View className="flex-row items-center gap-2">
        <ClayIcon name="rest" size={16} color={colors.muted} />
        <Text className="t-caption">{t('schedule.today.restToday')}</Text>
      </View>
    );
  const skipped = state.kind === 'skipped';
  const action = skipped
    ? t('schedule.today.startAnyway')
    : t('schedule.today.start');
  return (
    <View className="flex-row items-center gap-3">
      <Text className="t-label flex-1" numberOfLines={2}>
        {skipped
          ? t('schedule.today.skipped')
          : t('schedule.today.todayIs', { name: state.workoutName })}
      </Text>
      {!skipped && (
        <Pressable accessibilityRole="button" hitSlop={6} onPress={onSkip}>
          <Text className="t-caption text-muted">
            {t('schedule.today.skip')}
          </Text>
        </Pressable>
      )}
      <Button
        accessibilityLabel={action}
        className="h-10 w-10 min-w-10 rounded-full bg-accent p-0"
        onPress={skipped ? onStartAnyway : onStart}
      >
        <ClayIcon name="play" size={18} color={colors.onInk} />
      </Button>
    </View>
  );
}
