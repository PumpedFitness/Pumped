import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alert, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from 'heroui-native';
import { useTodayWorkout } from '@/hooks/schedules/useTodayWorkout';
import { useScheduleWeek } from '@/hooks/schedules/useScheduleWeek';
import { useWorkoutLauncher } from '@/hooks/workouts/useWorkoutLauncher';
import { openCurrentWorkout } from '@/navigation/openCurrentWorkout';
import type { RootStackParamList } from '@/navigation/AppNavigator';
import { usePeriodizationDesign } from '../periodization/PeriodizationDesignContext';
import { shadows } from '@pumped/ui/theme/tokens';
import {
  ScheduleTodayHeader,
  ScheduleTodayActions,
} from './ScheduleTodayHeader';
import { ScheduleUpNextCard } from './ScheduleUpNextCard';
import { ScheduleWeekStrip } from './ScheduleWeekStrip';

type ActiveScheduleTabProps = {
  onGoToSchedules: () => void;
};

export function ActiveScheduleTab({ onGoToSchedules }: ActiveScheduleTabProps) {
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { today, skip, unskip } = useTodayWorkout();
  const {
    days,
    tomorrow,
    hasActiveSchedule,
    scheduleName,
    activePeriodization,
    activeScheduleId,
  } = useScheduleWeek();
  const { editDraft } = usePeriodizationDesign();
  const openProgram = () => {
    if (activePeriodization) {
      editDraft(activePeriodization);
      navigation.navigate('PeriodizationEditor');
    } else if (activeScheduleId) {
      navigation.navigate('ScheduleEditor', { scheduleId: activeScheduleId });
    }
  };
  const openNext = () => {
    const next = tomorrow.templates[0];
    if (!next) return openProgram();
    if (!activePeriodization) {
      navigation.navigate('WorkoutTemplateEditor', { templateId: next.id });
      return;
    }
    // Private workouts save into the program draft. Keep its editor underneath
    // so the user can save the program after editing tomorrow's workout.
    openProgram();
    for (const phase of activePeriodization.phases) {
      const workout = phase.workouts.find(item => item.template.id === next.id);
      if (workout) {
        navigation.push('PeriodizationWorkoutEditor', {
          phaseId: phase.id,
          workoutId: workout.id,
        });
        return;
      }
    }
  };
  const { currentWorkout, startTemplateWorkout, startPrivateWorkout } =
    useWorkoutLauncher();

  const startToday = () => {
    const template =
      today.kind === 'pending' || today.kind === 'skipped'
        ? today.template
        : null;
    if (!template) {
      return;
    }
    if (currentWorkout) {
      Alert.alert(
        t('plan.alerts.inProgressTitle'),
        t('plan.alerts.inProgressBody', { name: currentWorkout.name }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('plan.alerts.openWorkout'),
            onPress: () => openCurrentWorkout(navigation),
          },
        ],
      );
      return;
    }
    try {
      if (today.kind === 'pending' || today.kind === 'skipped') {
        if (today.source === 'periodization') {
          startPrivateWorkout(template);
        } else {
          startTemplateWorkout(template.id);
        }
      }
      openCurrentWorkout(navigation);
    } catch (error) {
      Alert.alert(
        t('plan.alerts.startFailedTitle'),
        error instanceof Error ? error.message : t('common.tryAgain'),
      );
    }
  };

  const startAnyway = () => {
    unskip();
    startToday();
  };

  const viewWorkout = (workoutId: string) => {
    navigation.navigate('CompletedWorkout', { workoutId });
  };

  return (
    <View
      className="mx-5 mt-4 rounded-[24px] bg-surface-card p-4 gap-3"
      style={shadows.card}
    >
      <View className="flex-row gap-3">
        <ScheduleTodayHeader
          onPress={openProgram}
          state={today}
          scheduleName={scheduleName}
        />
        {hasActiveSchedule && (
          <ScheduleUpNextCard onPress={openNext} tomorrow={tomorrow} />
        )}
      </View>
      {hasActiveSchedule && (
        <>
          <View className="gap-1 border-t border-border-hairline pt-2">
            <Text className="t-eyebrow text-muted">
              {t('schedule.week.title')}
            </Text>
            <ScheduleWeekStrip days={days} />
          </View>
          <ScheduleTodayActions
            state={today}
            onStart={startToday}
            onSkip={skip}
            onStartAnyway={startAnyway}
            onViewWorkout={viewWorkout}
          />
        </>
      )}
      {!hasActiveSchedule && (
        <Button
          variant="secondary"
          feedbackVariant="scale"
          onPress={onGoToSchedules}
        >
          <Button.Label>{t('schedule.browseLibrary')}</Button.Label>
        </Button>
      )}
    </View>
  );
}
