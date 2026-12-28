import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import { metricPlot, type MetricPoint } from './metricPlot';

type MetricChartProps = {
  data: readonly MetricPoint[];
  height?: number;
  lineColor?: string;
  yAxisUnit?: string;
};

export function MetricChart({
  data,
  height = 160,
  lineColor = '#46583C',
  yAxisUnit = '',
}: MetricChartProps) {
  const { i18n } = useTranslation();
  const plot = metricPlot(data, i18n.language, yAxisUnit);
  if (!plot) return null;
  const plotHeight = height - 20;

  return (
    <Animated.View
      entering={FadeIn.duration(350)}
      style={{ height }}
      className="flex-row gap-2 px-1"
    >
      <View className="flex-1">
        <Svg
          width="100%"
          height={plotHeight}
          viewBox="0 0 300 100"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="area" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={lineColor} stopOpacity={0.35} />
              <Stop offset="100%" stopColor={lineColor} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {plot.ticks.map(({ y }) => (
            <Line
              key={y}
              x1={0}
              x2={300}
              y1={y}
              y2={y}
              stroke="#34362C"
              strokeOpacity={0.1}
              strokeDasharray="4 4"
            />
          ))}
          <Path d={plot.path + ' L298 100 L2 100 Z'} fill="url(#area)" />
          <Path
            d={plot.path}
            fill="none"
            stroke={lineColor}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </Svg>
        <View className="flex-row justify-between">
          {plot.labels.map((label, index) => (
            <Text key={index} className="text-[10px] text-muted">
              {label}
            </Text>
          ))}
        </View>
      </View>
      <View
        style={{
          height: plotHeight,
          paddingVertical: plotHeight * 0.16 - 7,
          justifyContent: plot.ticks.length === 1 ? 'center' : 'space-between',
        }}
      >
        {plot.ticks.map(({ label, y }) => (
          <Text key={y} className="text-[10px] leading-[14px] text-muted">
            {label}
          </Text>
        ))}
      </View>
    </Animated.View>
  );
}
