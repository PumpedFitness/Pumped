import { formatWeight } from '@/utils/units';
import type {
  RecordMetric,
  SetRecords,
} from '@/data/local/workouts/workoutRecordCounts';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
import {
  buildExerciseStats,
  formatVolume,
} from '@/components/exercise/exerciseStats';
import { ExerciseBand } from '@/components/exercise/ExerciseBand';
import { ExerciseSetTable } from '@/components/exercise/set-table';
import type { ReadOnlyExerciseSetTableProps } from '@/components/exercise/set-table/exerciseSetTableModel';

type SessionExerciseSummaryProps = ReadOnlyExerciseSetTableProps & {
  index: number;
  recordsBySet?: SetRecords;
  name: string;
  eyebrow?: string;
  isCollapsed: boolean;
  onOpen?: () => void;
  onToggleCollapsed: () => void;
};

type SetChangeProps = { change: number };
function SetChange({ change }: SetChangeProps) {
  const { t } = useTranslation();
  if (!change) return null;
  return (
    <View className="rounded-full bg-surface-card px-1.5">
      <Text
        className="text-[11px] font-bold"
        style={{ color: change > 0 ? colors.success : colors.danger }}
      >
        {change > 0 ? '+' : '−'}
        {t('common.set', { count: Math.abs(change) })}
      </Text>
    </View>
  );
}

export function SessionExerciseSummary({
  index,
  recordsBySet,
  name,
  eyebrow,
  isCollapsed,
  onOpen,
  onToggleCollapsed,
  ...table
}: SessionExerciseSummaryProps) {
  const { t } = useTranslation();
  const recordCount = table.sets.reduce(
    (sum, set) => sum + (recordsBySet?.get(set.id)?.length ?? 0),
    0,
  );
  const stats = buildExerciseStats(table.sets, table.setTypesById);
  const change = table.previousSets
    ? stats.sets - table.previousSets.length
    : 0;
  const meta = isCollapsed ? colors.muted : colors.cream;
  return (
    <View className="gap-1.5">
      <ExerciseBand
        index={index}
        name={name}
        eyebrow={eyebrow}
        expanded={!isCollapsed}
        onOpen={onOpen}
        onToggle={onToggleCollapsed}
        accessory={
          recordCount > 0 ? (
            <View
              pointerEvents="none"
              accessible
              accessibilityLabel={t('history.item.records', {
                count: recordCount,
              })}
              className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${
                isCollapsed ? 'bg-accent-soft' : 'bg-surface-card'
              }`}
            >
              <ClayIcon name="crown" size={16} color={colors.accentPress} />
              <Text className="text-[12px] font-bold text-accent">
                {recordCount}
              </Text>
            </View>
          ) : (
            <View
              pointerEvents="none"
              className="h-6 w-6 items-center justify-center rounded-full bg-sage"
            >
              <ClayIcon name="check" size={14} color={colors.cream} />
            </View>
          )
        }
      >
        <Text
          className="text-[12px] font-medium tabular-nums"
          style={{ color: meta }}
        >
          {t('common.set', { count: stats.sets })}
        </Text>
        <SetChange change={change} />
        {stats.topWeightKg != null ? (
          <Text style={{ color: meta }} className="text-[12px] font-medium">
            · {formatWeight(stats.topWeightKg, table.weightUnit)}
          </Text>
        ) : null}
        {stats.volumeKg > 0 ? (
          <Text
            className="text-[12px] font-medium tabular-nums"
            style={{ color: meta }}
          >
            · {formatVolume(stats.volumeKg, table.weightUnit)}
          </Text>
        ) : null}
      </ExerciseBand>
      {!isCollapsed ? (
        <ExerciseSetTable
          {...table}
          renderSetFooter={(id: string) => (
            <SetRecordsFooter records={recordsBySet?.get(id)} />
          )}
        />
      ) : null}
    </View>
  );
}

const icons = {
  topWeight: 'crown',
  maxReps: 'award',
  volumeSet: 'target',
  estimated1Rm: 'trend',
} as const;

type SetRecordsFooterProps = { records?: readonly RecordMetric[] };

function SetRecordsFooter({ records }: SetRecordsFooterProps) {
  const { t } = useTranslation();
  if (!records?.length) return null;
  return (
    <View className="mx-3 flex-row flex-wrap gap-1.5 border-t border-border-hairline pt-2 pb-1.5">
      {records.map(metric => (
        <View
          key={metric}
          className="flex-row items-center gap-1 rounded-full bg-accent-soft px-2 py-1"
        >
          <ClayIcon name={icons[metric]} size={14} color={colors.accentPress} />
          <Text className="text-[12px] font-semibold text-accent">
            {t(`completedWorkout.records.${metric}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}
