import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
import {
  buildExerciseStats,
  formatVolume,
} from '@/components/exercise/CompletedExerciseHistorySection';
import { ExerciseBand } from '@/components/exercise/ExerciseBand';
import { buildReadOnlySetCards } from '@/components/exercise/set-table/readOnlySetCards';
import { SetTypeLabel } from '@/components/exercise/set-table/SetTypeLabel';
import { sessionResults } from './sessionResults';
import type { ReadOnlyExerciseSetTableProps } from '@/components/exercise/set-table/exerciseSetTableModel';

type SessionExerciseSummaryProps = ReadOnlyExerciseSetTableProps & {
  index: number;
  name: string;
  eyebrow?: string;
  isCollapsed: boolean;
  onOpen?: () => void;
  onToggleCollapsed: () => void;
};

type Row = ReturnType<typeof sessionResults>[number];
type ResultCellProps = { field: Row['fields'][number] };

function ResultCell({ field }: ResultCellProps) {
  const { hint } = field;
  return (
    <View className="flex-1 items-center">
      <Text className="text-[16px] font-bold tabular-nums text-foreground">
        {field.value}
      </Text>
      {hint && !hint.neutral ? (
        <Text
          style={{ color: hint.positive ? colors.success : colors.danger }}
          className="text-[11px] font-bold tabular-nums"
        >
          {hint.label}
        </Text>
      ) : null}
    </View>
  );
}

type ResultRowProps = { row: Row; showPrevious: boolean };
const label = 'text-center text-[11px] uppercase font-bold text-muted';

function DetailedResult({
  row: { card, fields },
  showPrevious,
}: ResultRowProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-2 rounded-2xl bg-surface-card p-3">
      <View className="flex-row flex-wrap items-center gap-2">
        <SetTypeLabel card={card} />
        {card.progressionBadgeText ? (
          <Text className="text-xs font-bold text-sage">
            {card.progressionBadgeText}
          </Text>
        ) : null}
      </View>
      {fields.map(field => (
        <View key={field.id} className="gap-1 border-t border-border-soft pt-2">
          {field.previous === undefined ? (
            <>
              <Text className="t-caption">{field.label}</Text>
              <Text className="t-body">{field.value}</Text>
            </>
          ) : (
            <View className="flex-row items-center gap-1">
              <Text className="t-label flex-1">{field.label}</Text>
              {showPrevious && !card.progressionBadgeText ? (
                <View className="flex-1 items-center">
                  <Text className={label}>
                    {t('completedWorkout.previous')}
                  </Text>
                  <Text className="t-caption">{field.previous}</Text>
                </View>
              ) : null}
              <ResultCell field={field} />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

function ResultRow({ row, showPrevious }: ResultRowProps) {
  const { t } = useTranslation();
  const { card, fields, showHeader } = row;
  if (!row.compact)
    return <DetailedResult row={row} showPrevious={showPrevious} />;
  return (
    <>
      {showHeader ? (
        <View className="flex-row items-center px-1 py-1">
          <Text className={label + ' w-24'}>{t('setTable.columns.type')}</Text>
          {showPrevious ? (
            <Text className={label + ' w-20'}>
              {t('completedWorkout.previous')}
            </Text>
          ) : null}
          {fields.map(field => (
            <Text key={field.id} className={label + ' flex-1'}>
              {field.label}
            </Text>
          ))}
        </View>
      ) : null}
      <View className="min-h-11 flex-row items-center rounded-2xl bg-surface-card px-1 py-1.5">
        <View className="w-24 items-center px-1">
          <SetTypeLabel card={card} />
        </View>
        {showPrevious ? (
          <Text
            className="w-20 text-center text-[12px] font-medium tabular-nums"
            style={{
              color: card.progressionBadgeText ? colors.success : colors.muted,
            }}
          >
            {card.progressionBadgeText ??
              fields.map(field => field.previous).join(' × ')}
          </Text>
        ) : null}
        {fields.map(field => (
          <ResultCell key={field.id} field={field} />
        ))}
      </View>
    </>
  );
}

function Results(props: ReadOnlyExerciseSetTableProps) {
  const { t } = useTranslation();
  const rows = sessionResults(buildReadOnlySetCards(t, props), t);
  return (
    <View className="gap-1.5">
      {rows.map(row => (
        <ResultRow
          key={row.card.key}
          row={row}
          showPrevious={!!props.previousSets?.length}
        />
      ))}
    </View>
  );
}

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
      {!isCollapsed ? <Results {...table} /> : null}
    </View>
  );
}
