import { Pressable, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TomorrowPlan } from '@/domain/schedules/scheduleWeekModel';

type ScheduleUpNextCardProps = {
  tomorrow: TomorrowPlan;
  onPress: () => void;
};

export function ScheduleUpNextCard({
  tomorrow,
  onPress,
}: ScheduleUpNextCardProps) {
  const { t } = useTranslation();
  const [first, ...rest] = tomorrow.templates;
  return (
    <Pressable
      testID="up-next"
      onPress={onPress}
      accessibilityRole="button"
      className="flex-1 gap-1 active:opacity-60"
      hitSlop={5}
    >
      <Text className="t-eyebrow text-muted">{t('schedule.upNext.title')}</Text>
      <Text className="text-[15px] font-bold text-foreground" numberOfLines={1}>
        {tomorrow.isRest || !first ? t('schedule.upNext.rest') : first.name}
      </Text>
      {rest.length > 0 && (
        <Text className="t-caption">
          {t('schedule.upNext.plusMore', { count: rest.length })}
        </Text>
      )}
    </Pressable>
  );
}
