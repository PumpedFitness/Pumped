import { HealthSyncProgress } from '@/components/health/HealthSyncProgress';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { CTAButton } from '@pumped/ui/clay/CTAButton';
import { useTranslation } from 'react-i18next';
import { IndexHeader } from '@pumped/ui/clay/IndexHeader';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { SegmentedControl } from '@pumped/ui/clay/SegmentedControl';
import { colors, motion } from '@pumped/ui/theme/tokens';
import { ProfileAvatarButton } from '@/components/layout/ProfileAvatarButton';
import { useHealthSettingsStore } from '@/stores/healthSettingsStore';
import { useHealthConnection } from '@/hooks/health/useHealthConnection';
import { useHealthSnapshot } from '@/hooks/health/useHealthSnapshot';
import {
  formatChartDate,
  formatMetric,
  syncedAtKey,
} from '@/utils/formatMetric';
import { DeviationRow } from './components/DeviationRow';
import { ReadinessHero } from './components/ReadinessHero';
import { IllnessPanel } from './components/IllnessPanel';
import { ScaleLegend } from './components/ScaleLegend';
import { SleepPanel } from './components/SleepPanel';
import { VitalsSection } from './components/VitalsSection';

const SEGMENTS = ['recovery', 'sleep', 'vitals', 'illness'] as const;

/**
 * Wie oft „vor 3 Minuten" nachgerechnet wird.
 *
 * Ohne das bliebe die Zeile auf dem Stand des letzten Renders stehen und
 * behauptete nach einer Stunde noch „gerade eben" — genau die Aussage, die der
 * Nutzer hier prüfen will.
 */
const CLOCK_TICK_MS = 60_000;

function useMinuteTick(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}

type HealthSegment = (typeof SEGMENTS)[number];

export function HealthScreen() {
  const connection = useHealthConnection();
  const connected = useHealthSettingsStore(state => state.sourceConnected);
  const preview = useHealthSettingsStore(state => state.previewHealth);
  if (!connected && !preview) return <ConnectHealthPrompt />;
  return (
    <RecoveryDashboard
      connection={connection}
      preview={preview && !connected}
    />
  );
}

function ConnectHealthPrompt() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  return (
    <ScrollView contentContainerClassName="flex-grow px-5 pt-4 pb-8">
      <IndexHeader
        title={t('tabs.recovery')}
        trailing={<ProfileAvatarButton />}
      />
      <View className="flex-1 items-center justify-center py-8">
        <View className="w-full max-w-[420px] items-center rounded-[28px] bg-surface-card px-5 py-6">
          <View className="size-16 items-center justify-center rounded-full bg-accent-soft">
            <ClayIcon name="pulse" size={32} color={colors.accent} />
          </View>
          <Text className="t-title mt-4 text-center">
            {t('health.connectTitle')}
          </Text>
          <Text className="mt-2 text-center text-[15px] leading-[22px] text-muted">
            {t('health.connectBody')}
          </Text>
          <CTAButton
            testID="recovery_choose_source"
            className="mt-6 self-stretch"
            label={t('health.chooseSource')}
            onPress={() =>
              navigation.navigate('SettingsGroup', { group: 'recovery' })
            }
          />
        </View>
      </View>
    </ScrollView>
  );
}

type RecoveryDashboardProps = {
  preview: boolean;
  connection: ReturnType<typeof useHealthConnection>;
};

function RecoveryDashboard({ preview, connection }: RecoveryDashboardProps) {
  const { t, i18n } = useTranslation();
  const [segment, setSegment] = useState<HealthSegment>('recovery');
  const snapshot = useHealthSnapshot(new Date(), preview);
  const { result } = snapshot;

  const statusLine = useHealthStatus(
    connection,
    snapshot.referenceDate.daysStale,
    preview,
  );
  const refresh = (
    <RefreshControl
      refreshing={connection.isBusy}
      onRefresh={() => {
        // Ohne Verbindung gäbe es nichts zu holen; der Zug liefe ins Leere und
        // endete in einer Fehlermeldung, die nichts erklärt.
        if (connection.isConnected && !connection.isBusy)
          void connection.sync();
      }}
      tintColor={colors.muted}
    />
  );

  if (!snapshot.hasData) {
    // Auch hier scrollbar, sonst ließe sich ausgerechnet im leeren Zustand
    // nicht nachladen — dort, wo man es am ehesten versucht.
    return (
      <ScrollView
        contentContainerClassName="flex-grow px-5 pt-4 pb-8"
        refreshControl={refresh}
      >
        <IndexHeader
          title={t('tabs.recovery')}
          trailing={<ProfileAvatarButton />}
        />
        {connection.isBusy ? (
          <HealthSyncProgress />
        ) : (
          <View className="flex-1 items-center justify-center px-5">
            <ClayIcon name="pulse" size={34} color={colors.muted} />
            <Text className="text-[17px] font-semibold text-foreground mt-4 text-center">
              {t('health.metrics.emptyTitle')}
            </Text>
            <Text className="text-[13.5px] text-muted mt-2 text-center leading-[20px]">
              {t('health.metrics.emptyBody')}
            </Text>
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentContainerClassName="px-5 pt-4 pb-8"
      showsVerticalScrollIndicator={false}
      refreshControl={refresh}
    >
      <IndexHeader
        className="mb-4"
        title={t('tabs.recovery')}
        trailing={<ProfileAvatarButton />}
        subtitle={t('health.metrics.syncedLine', {
          date: formatChartDate(snapshot.referenceDate.date, i18n.language),
          status: statusLine,
        })}
      />
      <HealthSyncProgress />

      <SegmentedControl
        className="mb-4"
        value={segment}
        options={SEGMENTS.filter(value => !preview || value !== 'illness').map(
          value => ({
            value,
            label: t(`health.segments.${value}`),
          }),
        )}
        onChange={value => setSegment(value as HealthSegment)}
      />

      <Animated.View
        key={segment}
        entering={FadeIn.duration(motion.fast)}
        exiting={FadeOut.duration(motion.fast)}
      >
        {segment === 'recovery' ? (
          <>
            <ReadinessHero
              result={result}
              observations={snapshot.observations}
            />

            <View className="mt-8">
              <View className="flex-row items-baseline justify-between mb-1">
                <Text className="text-[19px] font-[800] text-foreground tracking-[-0.3px]">
                  {t('health.metrics.contributions')}
                </Text>
                <Text className="text-[12px] text-muted">
                  {t('health.metrics.vsWindow', { days: result.params.window })}
                </Text>
              </View>
              <ScaleLegend />
              <View className="rounded-[22px] border border-border-hairline bg-surface-card px-4 divide-y divide-border-hairline">
                {result.contributions.map(entry => (
                  <DeviationRow key={entry.metric} contribution={entry} />
                ))}
              </View>
            </View>
          </>
        ) : null}

        {segment === 'sleep' ? (
          <SleepPanel
            analysis={snapshot.sleep}
            score={snapshot.sleepScore}
            heartRateCurve={snapshot.heartRateCurve}
            breathingByStage={snapshot.nightBreathing}
            restingBand={
              result.contributions.find(entry => entry.metric === 'rhr')
                ?.usualRange ?? null
            }
            restingHeartRate={
              snapshot.series.get('rhr')?.get(snapshot.referenceDate.date) ??
              null
            }
            respiratoryRate={
              snapshot.series.get('resp')?.get(snapshot.referenceDate.date) ??
              null
            }
            formatHours={value => formatMetric('sleep', value)}
            formatHour={epochSeconds =>
              // Feste 24-Stunden-Zählung statt der Gebietsschema-Vorgabe: Auf
              // einer Achse, die über Mitternacht läuft, ist „12 AM" die
              // unklarste aller Zeitangaben.
              new Date(epochSeconds * 1000).toLocaleTimeString(i18n.language, {
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
              })
            }
          />
        ) : null}

        {segment === 'vitals' ? <VitalsSection snapshot={snapshot} /> : null}

        {segment === 'illness' ? (
          <IllnessPanel
            annotations={snapshot.annotations}
            series={snapshot.series}
            referenceDate={snapshot.referenceDate.date}
            locale={i18n.language}
          />
        ) : null}
      </Animated.View>
    </ScrollView>
  );
}

function useHealthStatus(
  connection: ReturnType<typeof useHealthConnection>,
  daysStale: number,
  preview: boolean,
) {
  const { t } = useTranslation();
  const synced = syncedAtKey(connection.lastSyncedAt, useMinuteTick());
  // Rangfolge: was gerade passiert, dann wie alt die **Messung** ist, sonst
  // wann zuletzt nachgesehen wurde. Die mittlere Stufe hat Vorrang, weil nur
  // sie zum Handeln auffordert — ein frischer Sync über alten Daten sähe sonst
  // nach Aktualität aus.
  return preview
    ? t('health.preview')
    : connection.isBusy
    ? t('health.settings.syncing')
    : daysStale > 0
    ? t('health.metrics.stale', { count: daysStale })
    : t(synced.key, { count: synced.count });
}
