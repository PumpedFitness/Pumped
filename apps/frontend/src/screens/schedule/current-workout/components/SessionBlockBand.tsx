import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCurrentWorkoutStore } from '@/stores/currentWorkoutStore';
import { Pressable, Text, View } from 'react-native';
import { colors, shadows } from '@pumped/ui/theme/tokens';
import { ClayIcon, type IconName } from '@pumped/ui/icons/ClayIcon';
import type { ExerciseSectionState } from '@/components/exercise/ExerciseSectionHeader';

export type ExerciseLink = { exerciseId: string; name: string };

type SessionBlockBandProps = {
  index: number;
  title: ExerciseLink | ExerciseLink[];
  onArrange: () => void;
  /** Small label above the title — what kind of block this is. */
  eyebrow?: string;
  eyebrowIcon?: IconName;
  /** Progress chip text; replaced by a check once the block is done. */
  statusLabel: string;
  state: ExerciseSectionState;
  onRemove?: () => void;
  removeAccessibilityLabel?: string;
};

// Chips on the terracotta band: a wash of the same cream the text is set in, so
// they read as recessed rather than as a second colour.
const ON_ACCENT_CHIP = 'rgba(244, 242, 239, 0.22)';

/**
 * The band that pins above a block's sets — one exercise or a whole superset.
 *
 * A floating, rounded card rather than a full-bleed slab: everything else on
 * this screen is a clay surface with a radius, and a square edge-to-edge bar
 * read as a system banner sitting on top of the app instead of part of it. The
 * wrapper stays opaque because the band is a sticky header — the sets have to
 * disappear behind it, not beside it.
 *
 * Active is always the app accent, never the workout's own colour: the template
 * colour marks the workout in the calendar and its library card, but while you
 * are training "active" has to mean one thing everywhere.
 */
export function SessionBlockBand({
  index,
  title,
  onArrange,
  eyebrow,
  eyebrowIcon,
  statusLabel,
  state,
  onRemove,
  removeAccessibilityLabel,
}: SessionBlockBandProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();

  const isActive = state === 'active';

  // Only the active band inverts. The others keep ink titles: they are what you
  // are scrolling towards, and a muted title made the whole plan unreadable.
  const ink = isActive ? colors.cream : colors.ink;
  const meta = isActive ? colors.cream : colors.muted;

  const status = <BlockStatus state={state} statusLabel={statusLabel} />;

  return (
    <View className="bg-background px-4 pb-2 pt-1.5">
      <View
        className="flex-row items-center gap-1.5 rounded-[22px] px-2 py-2.5"
        style={[
          {
            backgroundColor: isActive ? colors.accent : colors.card,
            borderWidth: 1,
            borderColor: isActive ? colors.accent : colors.line,
          },
          // Lift only what you are on, so the elevation itself points at it.
          // A neutral shadow, not the accent one — an orange halo under an
          // already-orange band read as glow rather than as depth.
          isActive ? shadows.row : null,
        ]}
      >
        <Pressable
          onPress={onArrange}
          onLongPress={onArrange}
          hitSlop={5}
          accessibilityRole="button"
          accessibilityLabel={t('currentWorkout.arrange')}
          testID={`arrange-exercise-${index}`}
          className="h-7 w-7 items-center justify-center rounded-full"
          style={{ backgroundColor: isActive ? colors.cream : colors.cardSunk }}
        >
          <Text
            className="text-[12px] font-bold tabular-nums"
            style={{ color: isActive ? colors.accent : colors.muted }}
          >
            {index + 1}
          </Text>
        </Pressable>

        <View className="min-w-0 flex-1 gap-0.5 justify-center min-h-8">
          {/* With an eyebrow the status rides up beside it, so a two-exercise
              superset name gets the whole second line instead of truncating
              against a chip. */}
          {eyebrow ? (
            <View className="flex-row items-center gap-1">
              {eyebrowIcon ? (
                <ClayIcon name={eyebrowIcon} size={12} color={meta} />
              ) : null}
              <Text
                className="t-eyebrow min-w-0 shrink"
                numberOfLines={1}
                style={{ color: meta }}
              >
                {eyebrow}
              </Text>
              <View className="flex-1" />
              {status}
            </View>
          ) : null}
          {!Array.isArray(title) ? (
            <Pressable
              accessibilityRole="button"
              className="min-h-8 justify-center"
              onPress={() =>
                navigation.navigate('EditExercise', {
                  exerciseId: title.exerciseId,
                })
              }
            >
              <Text
                className="t-heading"
                numberOfLines={1}
                style={{ color: ink }}
              >
                {title.name}
              </Text>
            </Pressable>
          ) : (
            <Text
              className="t-heading"
              numberOfLines={2}
              style={{ color: ink }}
            >
              {title.map((member, i) => (
                <Text
                  key={member.exerciseId}
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('EditExercise', {
                      exerciseId: member.exerciseId,
                    })
                  }
                >
                  {i > 0 ? ' · ' : ''}
                  {member.name}
                </Text>
              ))}
            </Text>
          )}
        </View>

        {eyebrow ? null : status}
        {!Array.isArray(title) ? (
          <ReplaceExerciseButton
            title={title.name}
            exerciseId={title.exerciseId}
            meta={meta}
            testID={`replace-exercise-${index}`}
          />
        ) : null}

        {onRemove ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={removeAccessibilityLabel}
            hitSlop={3}
            className="h-8 w-8 items-center justify-center rounded-full"
            onPress={onRemove}
          >
            <ClayIcon name="trash" size={16} color={meta} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

type ReplaceExerciseButtonProps = {
  exerciseId: string;
  title: string;
  meta: string;
  testID?: string;
};
export function ReplaceExerciseButton({
  exerciseId,
  title,
  meta,
  testID,
}: ReplaceExerciseButtonProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('currentWorkout.replaceA11y', {
        name: title,
      })}
      testID={testID}
      hitSlop={3}
      className="h-8 w-8 items-center justify-center"
      onPress={() =>
        navigation.navigate('ExerciseSelection', {
          selectedExerciseIds:
            useCurrentWorkoutStore
              .getState()
              .currentWorkout?.exercises.map(item => item.exerciseId) ?? [],
          returnRouteKey: route.key,
          replaceExerciseId: exerciseId,
        })
      }
    >
      <ClayIcon name="swap" size={17} color={meta} />
    </Pressable>
  );
}

type BlockStatusProps = Pick<SessionBlockBandProps, 'state' | 'statusLabel'>;
function BlockStatus({ state, statusLabel }: BlockStatusProps) {
  const isFinished = state === 'finished';
  const isActive = state === 'active';
  return isFinished ? (
    <View className="h-6 w-6 items-center justify-center rounded-full bg-moss">
      <ClayIcon name="check" size={13} color={colors.cream} />
    </View>
  ) : (
    <View
      className="rounded-full px-2 py-1"
      style={{ backgroundColor: isActive ? ON_ACCENT_CHIP : colors.cardSunk }}
    >
      <Text
        className="text-[12px] font-bold tabular-nums"
        style={{ color: isActive ? colors.cream : colors.muted }}
      >
        {statusLabel}
      </Text>
    </View>
  );
}
