import type { ReactNode } from 'react';
import { View } from 'react-native';
import { colors } from '../theme/tokens';

// Soft warm wash applied behind a favorited row.
const FAVORITE_WASH = 'rgba(194, 151, 76, 0.12)';

type FavoriteHighlightProps = {
  children: ReactNode;
  favorited: boolean;
  borderRadius?: number;
};

// The favorited visual: a warm border + soft wash. Extracted so rows that pair
// favoriting with another swipe action (e.g. delete) can reuse the highlight
// without nesting swipe gestures.
export function FavoriteHighlight({
  children,
  favorited,
  borderRadius = 0,
}: FavoriteHighlightProps) {
  return (
    <View
      className="overflow-hidden"
      style={
        favorited
          ? {
              borderRadius,
              borderWidth: 1,
              borderColor: colors.warning,
              backgroundColor: FAVORITE_WASH,
            }
          : { borderRadius }
      }
    >
      {children}
    </View>
  );
}
