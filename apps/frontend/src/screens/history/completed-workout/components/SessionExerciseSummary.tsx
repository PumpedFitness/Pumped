import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
import {
  buildExerciseStats,
  formatVolume,
} from '@/components/exercise/CompletedExerciseHistorySection';
import { ExerciseBand } from '@/components/exercise/ExerciseBand';
import { ExerciseSetTable } from '@/components/exercise/set-table';
import type { ReadOnlyExerciseSetTableProps } from '@/components/exercise/set-table/exerciseSetTableModel';

type SessionExerciseSummaryProps = ReadOnlyExerciseSetTableProps & {
  index: number;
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
  name,
  eyebrow,
  isCollapsed,
  onOpen,
  onToggleCollapsed,
  ...table
}: SessionExerciseSummaryProps) {
  const { t } = useTranslation();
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
          <View
            pointerEvents="none"
            className="h-6 w-6 items-center justify-center rounded-full bg-sage"
          >
            <ClayIcon name="check" size={14} color={colors.cream} />
          </View>
        }
      >
        <Text
          className="text-[12px] font-medium tabular-nums"
          style={{ color: meta }}
        >
          {t('common.set', { count: stats.sets })}
        </Text>
        <SetChange change={change} />
        {stats.volumeKg > 0 ? (
          <Text
            className="text-[12px] font-medium tabular-nums"
            style={{ color: meta }}
          >
            · {formatVolume(stats.volumeKg, table.weightUnit)}
          </Text>
        ) : null}
      </ExerciseBand>
      {!isCollapsed ? <ExerciseSetTable {...table} standalone /> : null}
    </View>
  );
}
