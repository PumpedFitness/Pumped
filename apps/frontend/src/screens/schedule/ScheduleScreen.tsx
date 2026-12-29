import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/components/layout/AppShell';
import { ProfileAvatarButton } from '@/components/layout/ProfileAvatarButton';
import { IndexHeader } from '@pumped/ui/clay/IndexHeader';
import { GroupedSearch } from '@/components/layout/GroupedSearch';
import { useScheduleWeek } from '@/hooks/schedules/useScheduleWeek';
import { weekCounts } from '@/domain/schedules/scheduleWeekModel';
import { ActiveScheduleTab } from './components/ActiveScheduleTab';
import { SchedulesTab } from './components/SchedulesTab';
import { PeriodizationListTab } from './periodization/PeriodizationListTab';

export function ScheduleScreen() {
  const { t } = useTranslation();
  const { days, hasActiveSchedule } = useScheduleWeek();

  const { done, planned } = weekCounts(days);
  const subtitle = hasActiveSchedule
    ? t('schedule.headerState', { done, planned })
    : t('schedule.headerNoPlan');

  return (
    <AppShell showTabBar>
      <View className="bg-background px-5 pt-4 gap-4">
        <IndexHeader
          title={t('schedule.title')}
          subtitle={subtitle}
          trailing={<ProfileAvatarButton />}
        />
      </View>
      <GroupedSearch
        placeholder={t('schedule.searchAll')}
        groups={[
          {
            value: 'schedules',
            label: t('schedule.segments.schedules'),
            component: SchedulesTab,
          },
          {
            value: 'periodization',
            label: t('schedule.segments.periodization'),
            component: PeriodizationListTab,
          },
        ]}
        header={select => (
          <ActiveScheduleTab onGoToSchedules={() => select('schedules')} />
        )}
      />
    </AppShell>
  );
}
