import { buildGridGeometry, placementPoint } from '../widgetGridGeometry';
import {
  packPlacements,
  targetColumnFromCenter,
} from '@/lib/widgets/widgetGridModel';

const layout = packPlacements([
  { id: 'actions', type: 'quickActions', colSpan: 3 },
  { id: 'session', type: 'todaySession', colSpan: 3 },
  { id: 'wide', type: 'tonnageWide', colSpan: 2 },
  { id: 'compact', type: 'bodyweightCompact', colSpan: 1 },
  { id: 'notices', type: 'notifications', colSpan: 3 },
]);

it('moves the session below expanding actions and measures mixed rows by their tallest card', () => {
  const heights = new Map([
    ['session', 310],
    ['compact', 96],
    ['wide', 128],
    ['notices', 82],
  ]);
  for (const height of [92, 348, 215, 92]) {
    heights.set('actions', height);
    const grid = buildGridGeometry(
      layout,
      heights,
      324,
      true,
      12,
      112,
      1,
      () => 92,
    );
    expect(placementPoint(layout[1], grid, 12).y).toBe(height + 12);
    expect(grid.rowHeights).toEqual([height, 310, 128, 82, 112]);
    expect(grid.rowTops[3]).toBe(height + 310 + 128 + 36);
  }
});

it('keeps a card in its column until it crosses halfway to the next slot', () => {
  for (const span of [1, 2]) {
    const center = (span * 100 + (span - 1) * 12) / 2;
    expect(targetColumnFromCenter(center + 55, 100, 12, span)).toBe(0);
    expect(targetColumnFromCenter(center + 57, 100, 12, span)).toBe(1);
  }
});
