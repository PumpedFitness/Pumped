import { Text, View } from 'react-native';
import type { SetCardModel } from './exerciseSetTableModel';
import { setTypeColorTokens } from './setTypeColors';

type SetTypeLabelProps = { card: SetCardModel };
export function SetTypeLabel({ card }: SetTypeLabelProps) {
  const tone = setTypeColorTokens(card.setTypeColor);
  return (
    <View
      className="max-w-full rounded-xl px-2 py-1"
      style={{ backgroundColor: tone.soft }}
    >
      <Text className="text-center text-[12px] font-semibold text-foreground">
        {card.setTypeLabel}
      </Text>
    </View>
  );
}
