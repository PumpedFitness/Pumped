import { WidgetValue } from '@/features/dashboard/widgets/shell/WidgetValue';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '@pumped/ui/clay/Card';
import { Badge } from '@pumped/ui/clay/Badge';
import { BarGroup } from '@pumped/ui/clay/BarGroup';
import { colors } from '@pumped/ui/theme/tokens';
import { useHomeWidgetData } from '@/features/dashboard/useHomeWidgetData';
import { WidgetLabelRow } from '../shell/WidgetLabelRow';

type WidgetProps = { colSpan: number; width: number };

// bar-idle for all but the last two bars (ink, accent) per the v2 spec.
function barColors(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    if (i === n - 1) return colors.accent;
    if (i === n - 2) return colors.ink;
    return colors.barIdle;
  });
}

function TonnageValue({ value }: { value: number }) {
  const { t } = useTranslation();
  return (
    <WidgetValue value={value.toFixed(1)} unit={t('widgets.tonnage.unit')} />
  );
}

export function TonnageCompactWidget(_props: WidgetProps) {
  const { t } = useTranslation();
  const { tonnageTonnes } = useHomeWidgetData();
  return (
    <Card radius="lg" pad={15}>
      <View className="min-h-[98px] justify-between gap-[10px]">
        <WidgetLabelRow label={t('widgets.tonnage.title')} />
        <TonnageValue value={tonnageTonnes} />
      </View>
    </Card>
  );
}

export function TonnageWideWidget(_props: WidgetProps) {
  const { t } = useTranslation();
  const { tonnageTonnes, tonnageBars } = useHomeWidgetData();
  const heights =
    tonnageBars.length > 0
      ? tonnageBars
      : [0.34, 0.52, 0.44, 0.68, 0.6, 0.82, 1];
  return (
    <Card radius="lg" pad={16}>
      <View className="gap-[12px]">
        <WidgetLabelRow
          label={t('widgets.tonnage.title')}
          right={<Badge tone="accent">{FORMULA_SYMBOL}</Badge>}
        />
        <TonnageValue value={tonnageTonnes} />
        <BarGroup
          heights={heights}
          height={34}
          gap={4}
          colors={barColors(heights.length)}
        />
      </View>
    </Card>
  );
}

const FORMULA_SYMBOL = 'ƒx';
