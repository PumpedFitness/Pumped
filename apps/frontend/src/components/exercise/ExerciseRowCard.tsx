import type { ReactNode } from 'react';
import { standardMedia } from '@/data/local/seed/standardExercises';
import type { ExerciseOption } from '@/types/exercise';
import { Image, Pressable, Text, View } from 'react-native';
import { colors } from '@pumped/ui/theme/tokens';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';

type ExerciseRowCardProps = {
  exercise: ExerciseOption;
  metadata?: string;
  compact?: boolean;
  onPress: () => void;
  /**
   * When provided the card renders as a checkbox row (selection variant);
   * when omitted it renders as a plain button row (library variant).
   */
  selected?: boolean;
  trailing?: ReactNode;
  /** Marker rendered next to the name (e.g. an in-use badge). */
  badge?: ReactNode;
  pressedClassName?: string;
  testID?: string;
};

export function ExerciseRowCard({
  exercise,
  metadata,
  compact = false,
  onPress,
  selected,
  trailing,
  badge,
  pressedClassName,
  testID,
}: ExerciseRowCardProps) {
  const isSelectable = selected !== undefined;

  return (
    <Pressable
      testID={testID}
      accessibilityRole={isSelectable ? 'checkbox' : 'button'}
      accessibilityState={isSelectable ? { checked: selected } : undefined}
      className={`flex-row items-center gap-3 rounded-[20px] border ${
        compact ? 'min-h-14 px-3 py-2' : 'min-h-20 p-4'
      } ${
        selected
          ? 'border-accent bg-accent-soft'
          : 'border-border-hairline bg-surface-card'
      }${pressedClassName ? ` ${pressedClassName}` : ''}`}
      onPress={onPress}
    >
      <ExerciseThumbnail
        exercise={exercise}
        selected={selected}
        compact={compact}
      />
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Text
            numberOfLines={compact ? 2 : undefined}
            className={
              compact
                ? 'text-[15px] font-bold text-foreground flex-1'
                : 't-heading flex-1'
            }
          >
            {exercise.name}
          </Text>
          {badge}
        </View>
        {metadata ? (
          <Text className="t-caption mt-1" numberOfLines={2}>
            {metadata}
          </Text>
        ) : null}
      </View>

      {trailing}
    </Pressable>
  );
}

type ExerciseThumbnailProps = Pick<
  ExerciseRowCardProps,
  'exercise' | 'selected' | 'compact'
>;

function ExerciseThumbnail({
  exercise,
  selected,
  compact,
}: ExerciseThumbnailProps) {
  const preview = exercise.picture
    ? { uri: exercise.picture }
    : standardMedia(exercise)?.thumbnail;
  return (
    <View
      className={`${
        compact ? 'h-9 w-9' : 'h-11 w-11'
      } items-center justify-center rounded-[14px] ${
        selected ? 'bg-accent' : 'bg-surface-sunk'
      }`}
    >
      {preview && !selected ? (
        <Image
          source={preview}
          className="h-full w-full rounded-[14px]"
          resizeMode="contain"
        />
      ) : (
        <ClayIcon
          name={selected ? 'check' : 'dumbbell'}
          size={21}
          color={selected ? colors.accentInk : colors.ink2}
          stroke={selected ? 2.4 : 1.75}
        />
      )}
    </View>
  );
}
