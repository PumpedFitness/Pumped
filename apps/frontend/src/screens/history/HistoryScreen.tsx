import { HistoryCalendar } from './components/HistoryCalendar';
import { periodBounds, type HistoryPeriod } from './components/historyPeriod';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { IndexHeader } from '@pumped/ui/clay/IndexHeader';
import { ProfileAvatarButton } from '@/components/layout/ProfileAvatarButton';
import { AppShell } from '@/components/layout/AppShell';
import { TabBarInsetSpacer } from '@/components/layout/TabBarInsetSpacer';
import { SearchInput } from '@pumped/ui/forms/SearchInput';
import { WorkoutHistoryList } from '@/features/workout-history/WorkoutHistoryList';
import {
  useHistorySummary,
  useWorkoutHistory,
} from '@/hooks/workouts/useWorkoutHistory';
import type { RootStackParamList } from '@/navigation/AppNavigator';

export function HistoryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t, i18n } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const { total, earliest: oldest } = useHistorySummary();
  const [period, setPeriod] = useState<HistoryPeriod>(() => ({
    anchor: new Date(),
    months: 1,
  }));
  const { start, end } = periodBounds(period);
  const { workouts: inPeriod, deleteWorkout } = useWorkoutHistory({
    from: start.getTime(),
    until: end.getTime(),
  });
  const earliest =
    oldest === null
      ? ''
      : new Date(oldest).toLocaleDateString(i18n.language, {
          month: 'long',
          year: 'numeric',
        });
  const filteredWorkouts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    const visible = period.day
      ? inPeriod.filter(w => {
          const date = new Date(w.startedAt);
          return (
            date.getMonth() === period.anchor.getMonth() &&
            date.getDate() === period.day
          );
        })
      : inPeriod;
    if (!query) return visible;

    return visible.filter(workout =>
      [
        workout.name,
        workout.notes ?? '',
        ...workout.exerciseNames,
        ...workout.muscleGroupNames,
      ]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [searchQuery, inPeriod, period.day, period.anchor]);

  return (
    <AppShell showTabBar>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-8 pt-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <IndexHeader
          title={t('history.title')}
          subtitle={
            total === 0
              ? t('history.headerEmpty')
              : t('history.headerState', {
                  count: total,
                  since: earliest,
                })
          }
          trailing={
            <View className="flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('tabs.trends')}
                onPress={() => navigation.navigate('Trends')}
                className="w-11 h-11 rounded-full items-center justify-center border border-border-hairline bg-surface-card active:opacity-70"
              >
                <ClayIcon name="trend" size={20} color={colors.muted} />
              </Pressable>
              <ProfileAvatarButton />
            </View>
          }
        />

        <HistoryCalendar
          period={period}
          onChange={setPeriod}
          workouts={inPeriod}
        />
        <SearchInput
          accessibilityLabel={t('history.searchA11y')}
          placeholder={t('history.searchPlaceholder')}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <WorkoutHistoryList
          deletable
          hasPeriodFilter={total > 0}
          workouts={filteredWorkouts}
          hasSearchQuery={searchQuery.trim().length > 0}
          onWorkoutPress={workoutId =>
            navigation.navigate('CompletedWorkout', { workoutId })
          }
          onWorkoutDelete={deleteWorkout}
        />

        <TabBarInsetSpacer />
      </ScrollView>
    </AppShell>
  );
}
