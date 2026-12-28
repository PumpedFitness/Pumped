import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useHealthSync } from '@/hooks/useHealthConnection';
import { MetricId } from '@/lib/health/ids';

const labels = {
  [MetricId.dailyHeartRateVariability]: 'health.metric.hrv',
  [MetricId.dailyRestingHeartRate]: 'health.metric.rhr',
  [MetricId.sleep]: 'health.metric.sleep',
  [MetricId.dailyRespiratoryRate]: 'health.metric.resp',
  [MetricId.respiratoryRateSleepSummary]: 'health.settings.syncBreathing',
  [MetricId.dailySleepTemperatureDerivations]: 'health.metric.temp',
} as const;

export function HealthSyncProgress() {
  const { t } = useTranslation();
  const progress = useHealthSync(state => state.progress);
  if (!progress) return null;
  const { metric, phase, index, total, fraction } = progress;
  const label =
    phase === 'nights'
      ? t('health.settings.syncNights')
      : phase === 'workouts'
      ? t('health.settings.syncWorkouts')
      : metric in labels
      ? t(labels[metric as keyof typeof labels])
      : t('health.settings.syncing');
  const step = t('health.settings.syncStep', { step: index + 1, total });
  const percent = Math.floor(fraction * 100);
  return (
    <View
      className="gap-2 px-4 py-3"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent, text: step }}
    >
      <View className="flex-row items-center gap-2">
        <Text className="flex-1 text-[13px] font-semibold text-foreground">
          {label}
        </Text>
        <Text className="text-[12px] tabular-nums text-muted">{step}</Text>
      </View>
      <View className="h-1.5 overflow-hidden rounded-full bg-surface-sunk">
        <View
          className="h-full rounded-full bg-accent"
          style={{ width: `${percent}%` }}
        />
      </View>
    </View>
  );
}
