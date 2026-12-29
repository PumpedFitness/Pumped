import { Text, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BODY_HIGHLIGHTER_PARTS,
  BODY_HIGHLIGHTER_MUSCLE_GROUPS,
  BodyPartHighlighter,
} from '@/components/body';
import { formatVolume } from '@/components/exercise/exerciseStats';
import type { WeightUnit } from '@/data/local/schema/userProfile';
import type { WorkoutHistoryItem } from '@/domain/workouts/historyItem';
import { performedSetVolume } from '@/data/local/sets/setTypes';
import type { ExerciseOption } from '@/types/exercise';
import { colors } from '@pumped/ui/theme/tokens';

type WorkoutMuscleVolumeProps = {
  sets: WorkoutHistoryItem['sets'];
  exerciseById: ReadonlyMap<string, ExerciseOption>;
  weightUnit: WeightUnit;
};

const palette = ['#F3CCB7', '#EEA17A', colors.accent, '#AC4021'];

export function WorkoutMuscleVolume({
  sets,
  exerciseById,
  weightUnit,
}: WorkoutMuscleVolumeProps) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const totals = new Map<string, number>();
  for (const set of sets) {
    const ids = exerciseById.get(set.exerciseId)?.muscleGroupIds;
    if (!ids?.length) continue;
    // Exercises have no primary/secondary weighting. Count each set only once.
    const share = performedSetVolume(set) / ids.length;
    for (const id of ids) totals.set(id, (totals.get(id) ?? 0) + share);
  }
  const muscles = BODY_HIGHLIGHTER_MUSCLE_GROUPS.map(group => ({
    ...group,
    volume: totals.get(group.id) ?? 0,
  }))
    .filter(group => group.volume > 0)
    .sort((a, b) => b.volume - a.volume);
  if (!muscles.length) return null;
  const peak = muscles[0].volume;
  const rows = muscles.map(group => ({
    ...group,
    color: palette[Math.round((group.volume / peak) * (palette.length - 1))],
  }));
  const trained = rows.flatMap(group =>
    group.bodyParts.map(part => ({ part, color: group.color })),
  );
  const highlights = BODY_HIGHLIGHTER_PARTS.map(part => ({
    part,
    color: trained.find(item => item.part === part)?.color ?? '#D1CDC6',
  }));
  const stacked = width / fontScale < 380;

  return (
    <View
      className={`gap-3 rounded-xl bg-surface-card/60 px-3 py-3 ${
        stacked ? '' : 'flex-row items-center'
      }`}
    >
      <View
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        className="flex-row justify-center"
      >
        {(['front', 'back'] as const).map(view => (
          <BodyPartHighlighter
            key={view}
            view={view}
            scale={0.4}
            highlights={highlights}
            border={colors.card}
            defaultStroke={colors.card}
          />
        ))}
      </View>
      <View className={`gap-2 ${stacked ? '' : 'flex-1'}`}>
        <Text className="t-eyebrow">{t('completedWorkout.muscleVolume')}</Text>
        {rows.map(row => (
          <View key={row.id} className="flex-row items-center gap-1.5">
            <View
              className="size-2 rounded-full"
              style={{ backgroundColor: row.color }}
            />
            <Text className="flex-1 text-[13px] font-medium text-foreground">
              {row.name}
            </Text>
            <Text className="text-[13px] font-bold tabular-nums text-foreground">
              {formatVolume(row.volume, weightUnit)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
