import { BODY_HIGHLIGHTER_MUSCLE_GROUPS } from '@/lib/muscleGroups';
import { useMemo } from 'react';
import { View } from 'react-native';
import {
  BodyPartHighlighter,
  BODY_HIGHLIGHTER_PARTS,
  type BodyPartHighlight,
  type BodyHighlighterPart,
} from './BodyPartHighlighter';

const THUMBNAIL_PALETTE = ['#E7B792', '#D98C62', '#BC5E37', '#913C25'];
const INACTIVE_MUSCLE_COLOR = '#BDB7AE';

const partsByGroup = new Map<string, readonly BodyHighlighterPart[]>(
  BODY_HIGHLIGHTER_MUSCLE_GROUPS.map(group => [group.id, group.bodyParts]),
);

export function muscleMapHighlights(
  targets: Iterable<{ muscleGroupIds: readonly string[]; sets: number }>,
): BodyPartHighlight[] {
  const counts = new Map<BodyHighlighterPart, number>();
  for (const { muscleGroupIds, sets } of targets) {
    if (sets <= 0) continue;
    const parts = new Set(
      muscleGroupIds.flatMap(id => partsByGroup.get(id) ?? []),
    );
    for (const part of parts) {
      counts.set(part, (counts.get(part) ?? 0) + sets);
    }
  }

  const peak = Math.max(1, ...counts.values());
  const levels = THUMBNAIL_PALETTE.length;
  return Array.from(counts, ([part, sets]) => ({
    part,
    intensity: Math.ceil((sets / peak) * levels),
  }));
}

type MuscleMapThumbnailProps = {
  highlights: readonly BodyPartHighlight[];
  size: number;
};

export function MuscleMapThumbnail({
  highlights,
  size,
}: MuscleMapThumbnailProps) {
  const bodyHighlights = useMemo(() => {
    const byPart = new Map(
      highlights.map(highlight => [highlight.part, highlight]),
    );
    return BODY_HIGHLIGHTER_PARTS.map(
      part => byPart.get(part) ?? { part, color: INACTIVE_MUSCLE_COLOR },
    );
  }, [highlights]);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row items-center justify-center"
      style={{ width: size, height: size }}
    >
      {(['front', 'back'] as const).map(view => (
        <BodyPartHighlighter
          key={view}
          view={view}
          highlights={bodyHighlights}
          palette={THUMBNAIL_PALETTE}
          scale={(size - 2) / 400}
          border="none"
          defaultStrokeWidth={0}
        />
      ))}
    </View>
  );
}
