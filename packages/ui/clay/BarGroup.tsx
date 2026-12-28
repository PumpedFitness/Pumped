import { View } from 'react-native';
import { colors } from '../theme/tokens';

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

type BarGroupProps = {
  /** Per-bar heights as fractions 0..1. */
  heights: number[];
  /** Per-bar colors; defaults to bar-idle with the last two ink / accent. */
  colors?: string[];
  /** Overall cluster height (px). Default 34. */
  height?: number;
  /** Fixed bar width (px). If omitted, bars flex to fill. */
  barWidth?: number;
  /** Gap between bars (px). Default 4. */
  gap?: number;
  className?: string;
};

/**
 * BarGroup — a compact vertical bar cluster (Tonnage mini chart).
 * Bars grow from the baseline, radius 999. Default palette is bar-idle for
 * all but the final two bars (ink, then accent) per the v2 spec.
 */
export function BarGroup({
  heights,
  colors: barColors,
  height = 34,
  barWidth,
  gap = 4,
  className = '',
}: BarGroupProps) {
  const n = heights.length;

  const resolveColor = (i: number): string => {
    if (barColors && barColors[i]) return barColors[i];
    if (i === n - 1) return colors.accent;
    if (i === n - 2) return colors.ink;
    return colors.barIdle;
  };

  return (
    <View className={`flex-row items-end ${className}`} style={{ height, gap }}>
      {heights.map((h, i) => (
        <View
          key={i}
          className={`rounded-full ${barWidth ? '' : 'flex-1'}`}
          style={{
            height: Math.max(2, clamp01(h) * height),
            width: barWidth,
            backgroundColor: resolveColor(i),
          }}
        />
      ))}
    </View>
  );
}
