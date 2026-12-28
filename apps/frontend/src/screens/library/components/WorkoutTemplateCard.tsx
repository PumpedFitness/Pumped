import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from 'heroui-native';
import type { WorkoutTemplate } from '@/types/workout';
import { WorkoutMuscleAvatar } from '@/components/workout/WorkoutMuscleAvatar';
import { shadows, colors } from '@pumped/ui/theme/tokens';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';

type WorkoutTemplateCardProps = {
  template: WorkoutTemplate;
  onEdit: (template: WorkoutTemplate) => void;
  onStart: (template: WorkoutTemplate) => void;
  onOptions: (template: WorkoutTemplate) => void;
};

export function WorkoutTemplateCard({
  template,
  onEdit,
  onStart,
  onOptions,
}: WorkoutTemplateCardProps) {
  const { t } = useTranslation();
  return (
    <Pressable
      testID={`template-edit-${template.id}`}
      accessibilityRole="button"
      accessibilityLabel={t('plan.card.editA11y', { name: template.name })}
      className="flex-row items-center gap-2.5 rounded-[24px] bg-surface-card p-3 active:bg-surface-sunk"
      style={shadows.row}
      onPress={() => onEdit(template)}
    >
      <WorkoutMuscleAvatar
        picture={template.picture}
        volume={template.exercises.map(exercise => ({
          exerciseId: exercise.exerciseId,
          sets: exercise.sets.length,
        }))}
        icon={template.icon}
        color={template.color}
        size={36}
        radius={12}
      />
      <View className="flex-1 gap-1.5">
        <Text className="text-[16px] font-bold leading-[1.25] text-foreground">
          {template.name}
        </Text>
        {template.description ? (
          <Text className="text-[12px] font-medium leading-[1.4] text-muted">
            {template.description}
          </Text>
        ) : null}
      </View>
      <View className="shrink-0 gap-2">
        <Button
          testID={`template-options-${template.id}`}
          accessibilityLabel={t('plan.card.optionsA11y', {
            name: template.name,
          })}
          className="h-9 w-9 min-w-9 rounded-full p-0"
          variant="ghost"
          hitSlop={4}
          feedbackVariant="scale"
          onPress={event => {
            event.stopPropagation();
            onOptions(template);
          }}
        >
          <ClayIcon name="more" size={18} color={colors.ink} />
        </Button>
        <PlayButton template={template} onStart={onStart} />
      </View>
    </Pressable>
  );
}

type PlayButtonProps = Pick<WorkoutTemplateCardProps, 'template' | 'onStart'>;

function PlayButton({ template, onStart }: PlayButtonProps) {
  const { t } = useTranslation();
  return (
    <Button
      testID={`template-start-${template.id}`}
      accessibilityLabel={t('plan.card.startA11y', { name: template.name })}
      className="h-9 w-9 min-w-9 rounded-full bg-accent p-0"
      hitSlop={4}
      feedbackVariant="scale"
      onPress={event => {
        event.stopPropagation();
        onStart(template);
      }}
    >
      <ClayIcon name="play" size={16} color={colors.onInk} />
    </Button>
  );
}

export function CompactWorkoutTemplateRow({
  template,
  onEdit,
  onStart,
  onOptions,
}: WorkoutTemplateCardProps) {
  const { t } = useTranslation();
  return (
    <Pressable
      testID={`template-edit-${template.id}`}
      accessibilityRole="button"
      accessibilityLabel={t('plan.card.editA11y', { name: template.name })}
      accessibilityActions={[
        {
          name: 'longpress',
          label: t('plan.card.optionsA11y', { name: template.name }),
        },
      ]}
      onAccessibilityAction={event => {
        if (event.nativeEvent.actionName === 'longpress') onOptions(template);
      }}
      onPress={() => onEdit(template)}
      onLongPress={() => onOptions(template)}
      className="min-h-14 flex-row items-center gap-3 rounded-[20px] bg-surface-card pl-3 pr-2.5 py-2 active:bg-surface-sunk"
      style={shadows.row}
    >
      <WorkoutMuscleAvatar
        picture={template.picture}
        volume={template.exercises.map(exercise => ({
          exerciseId: exercise.exerciseId,
          sets: exercise.sets.length,
        }))}
        icon={template.icon}
        color={template.color}
        size={36}
        radius={14}
      />
      <Text
        className="flex-1 text-[15px] font-bold text-foreground"
        numberOfLines={1}
      >
        {template.name}
      </Text>
      <PlayButton template={template} onStart={onStart} />
    </Pressable>
  );
}
