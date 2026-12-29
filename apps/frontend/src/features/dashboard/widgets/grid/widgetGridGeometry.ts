import type { WidgetPlacement } from '@/types/widget';
import { GRID_COLUMNS } from '@/lib/widgets/widgetGridModel';

export type Point = { x: number; y: number };
export type GridGeometry = {
  height: number;
  rowHeights: number[];
  rowTops: number[];
  unitWidth: number;
};

/**
 * @param emptyRowHeight Height of a row holding no widget at all.
 * @param estimateHeight Stand-in for a widget that has not been measured yet.
 *   Falling back to `emptyRowHeight` here instead put every unmeasured widget
 *   in the same short slot, so the first painted frame stacked tall cards on
 *   top of their neighbours and the whole grid jumped once measurement landed.
 */
export function buildGridGeometry(
  placements: WidgetPlacement[],
  measuredHeights: ReadonlyMap<string, number>,
  containerWidth: number,
  dragging: boolean,
  gap: number,
  emptyRowHeight: number,
  virtualRows: number,
  estimateHeight: (placement: WidgetPlacement) => number,
): GridGeometry {
  const contentRows = placements.reduce(
    (max, placement) => Math.max(max, placement.row + 1),
    1,
  );
  const rowCount = contentRows + (dragging ? virtualRows : 0);
  const rowHeights = Array<number>(rowCount).fill(0);
  placements.forEach(placement => {
    rowHeights[placement.row] = Math.max(
      rowHeights[placement.row],
      measuredHeights.get(placement.id) ?? estimateHeight(placement),
    );
  });
  // Reserve drop space for vacant rows only. Short cards such as
  // notifications and a single row of actions use their actual height.
  for (let row = 0; row < rowCount; row++) {
    if (rowHeights[row] === 0) rowHeights[row] = emptyRowHeight;
  }
  const rowTops: number[] = [];
  rowHeights.forEach((height, row) => {
    rowTops[row] = row === 0 ? 0 : rowTops[row - 1] + rowHeights[row - 1] + gap;
  });
  return {
    height: rowTops[rowCount - 1] + rowHeights[rowCount - 1],
    rowHeights,
    rowTops,
    unitWidth: (containerWidth - (GRID_COLUMNS - 1) * gap) / GRID_COLUMNS,
  };
}

export function placementPoint(
  placement: WidgetPlacement,
  geometry: GridGeometry,
  gap: number,
): Point {
  return {
    x: placement.column * (geometry.unitWidth + gap),
    y: geometry.rowTops[placement.row] ?? 0,
  };
}
