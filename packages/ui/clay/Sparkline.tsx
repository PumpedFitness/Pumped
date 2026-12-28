import { smoothPath } from './smoothPath';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme/tokens';

type SparklineProps = {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
  fillArea?: boolean;
};

type Point = { x: number; y: number };

// Map raw values onto the drawable box, inset by half the stroke so round
// caps never clip at the edges. A flat series is pinned to the vertical center.
function toPoints(
  data: number[],
  width: number,
  height: number,
  pad: number,
): Point[] {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min;
  const innerW = Math.max(0, width - pad * 2);
  const innerH = Math.max(0, height - pad * 2);
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;

  return data.map((value, index) => {
    const t = span === 0 ? 0.5 : (value - min) / span;
    return {
      x: pad + index * stepX,
      y: pad + innerH * (1 - t),
    };
  });
}

// Catmull-Rom → cubic bezier for a smooth line through every point.
export function Sparkline({
  data,
  color = colors.accent,
  width = 64,
  height = 30,
  strokeWidth = 2,
  fillArea = false,
}: SparklineProps) {
  if (!data || data.length === 0) {
    return <Svg width={width} height={height} />;
  }

  const pad = strokeWidth / 2;
  const points = toPoints(data, width, height, pad);
  const linePath = smoothPath(points);
  const areaPath =
    fillArea && points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${height} L ${
          points[0].x
        } ${height} Z`
      : '';

  return (
    <Svg width={width} height={height}>
      {areaPath ? <Path d={areaPath} fill={color} fillOpacity={0.12} /> : null}
      <Path
        d={linePath}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
