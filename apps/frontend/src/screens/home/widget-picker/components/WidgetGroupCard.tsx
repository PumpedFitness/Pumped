import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Card } from '@pumped/ui/clay/Card';
import { Button } from '@pumped/ui/clay/Button';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { widgetMeta } from '@/lib/widgets/definitions';
import { widgetRegistry } from '@/features/dashboard/widgets/registry';
import { useHomescreenStore } from '@/stores/homescreenStore';
import { colors } from '@pumped/ui/theme/tokens';
import type { WidgetType } from '@/types/widget';

const PREVIEW_WIDTH_BY_SPAN = { 1: 108, 2: 228, 3: 348 } as const;
const PREVIEW_SCALE_BY_SPAN = { 1: 0.7, 2: 0.52, 3: 0.36 } as const;

type WidgetVariantPreviewProps = { type: WidgetType };

function WidgetVariantPreview({ type }: WidgetVariantPreviewProps) {
  const Component = widgetRegistry[type];
  const meta = widgetMeta[type];
  const colSpan = meta.colSpan;
  const width = PREVIEW_WIDTH_BY_SPAN[colSpan];
  const scale = PREVIEW_SCALE_BY_SPAN[colSpan];

  return (
    <View pointerEvents="none" className="h-[82px] w-[126px] overflow-hidden">
      <View
        style={{
          width,
          transform: [{ scale }],
          transformOrigin: 'top left',
        }}
      >
        <Component colSpan={colSpan} width={width} editing={false} />
      </View>
    </View>
  );
}

type WidgetGroupCardProps = {
  variants: WidgetType[];
  placedTypes: ReadonlySet<WidgetType>;
};

export function WidgetGroupCard({
  variants,
  placedTypes,
}: WidgetGroupCardProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const addWidget = useHomescreenStore(state => state.addWidget);
  const groupMeta = widgetMeta[variants[0]];

  return (
    <Card variant="card" radius="2xl" pad={0} className="mb-2 overflow-hidden">
      <View className="flex-row items-center gap-2.5 px-3.5 pb-1 pt-3">
        <View className="h-8 w-8 items-center justify-center rounded-[10px] bg-accent-soft">
          <ClayIcon name={groupMeta.icon} size={17} color={colors.accent} />
        </View>
        <Text className="text-[16px] font-bold text-foreground">
          {t(groupMeta.nameKey)}
        </Text>
      </View>

      {variants.map((type, index) => {
        const meta = widgetMeta[type];
        // Configurable widgets can be placed any number of times — each one
        // is set up in the config screen before it lands on the grid.
        const placed = !meta.configurable && placedTypes.has(type);
        const sizeLabel =
          meta.colSpan === 1
            ? t('widgetPicker.compact')
            : meta.colSpan === 2
            ? t('widgetPicker.wide')
            : t('widgetPicker.fullWidth');
        return (
          <View
            key={type}
            className={`flex-row items-center gap-2.5 px-3.5 py-2.5 ${
              index > 0 ? 'border-t border-border-hairline' : ''
            }`}
          >
            <WidgetVariantPreview type={type} />
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-foreground">
                {sizeLabel}
              </Text>
              <Text className="text-[11px] text-muted">
                {t('widgetPicker.columnsOf3', { count: meta.colSpan })}
              </Text>
            </View>
            <Button
              variant={placed ? 'ghost' : 'secondary'}
              size="sm"
              disabled={placed}
              onPress={() =>
                meta.configurable
                  ? navigation.navigate('MetricWidgetConfig', { type })
                  : addWidget(type)
              }
            >
              {placed ? t('widgetPicker.added') : t('common.add')}
            </Button>
          </View>
        );
      })}
    </Card>
  );
}
