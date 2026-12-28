import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/components/layout/AppShell';
import { GroupedSearch } from '@/components/layout/GroupedSearch';
import { ScreenHeader } from '@pumped/ui/clay/ScreenHeader';
import { ProfileAvatarButton } from '@/components/layout/ProfileAvatarButton';
import { useWorkoutTemplates } from '@/hooks/useWorkoutTemplates';
import { useExerciseOptions } from '@/hooks/useExerciseOptions';
import { WorkoutsLibrary } from './components/WorkoutsLibrary';
import { ExerciseLibrary } from './components/ExerciseLibrary';
import { SetTypeLibrary } from './set-type-library/SetTypeLibrary';

export function LibraryScreen() {
  const { t } = useTranslation();
  const { templates } = useWorkoutTemplates();
  const exercises = useExerciseOptions();

  return (
    <AppShell showTabBar>
      <View className="bg-background px-5 pt-4 gap-5">
        <ScreenHeader
          title={t('library.title')}
          subtitle={t('library.headerState', {
            workouts: templates.length,
            exercises: exercises.length,
          })}
          trailing={<ProfileAvatarButton />}
        />
      </View>
      <GroupedSearch
        resetOnTabChange
        placeholder={t('library.searchAll')}
        groups={[
          {
            value: 'workouts',
            label: t('library.segments.workouts'),
            component: WorkoutsLibrary,
          },
          {
            value: 'exercises',
            label: t('library.segments.exercises'),
            component: ExerciseLibrary,
          },
          {
            value: 'setTypes',
            label: t('library.segments.setTypes'),
            component: SetTypeLibrary,
          },
        ]}
      />
    </AppShell>
  );
}
