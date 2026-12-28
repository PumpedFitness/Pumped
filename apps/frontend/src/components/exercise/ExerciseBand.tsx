import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors, shadows } from '@pumped/ui/theme/tokens';

type ExerciseBandProps = {
  index: number;
  name: string;
  eyebrow?: string;
  expanded: boolean;
  onToggle: () => void;
  onOpen?: () => void;
  accessory?: ReactNode;
  children: ReactNode;
};

export function ExerciseBand({
  index,
  name,
  eyebrow,
  expanded,
  onToggle,
  onOpen,
  accessory,
  children,
}: ExerciseBandProps) {
  const { t } = useTranslation();
  const ink = expanded ? colors.cream : colors.ink;
  const meta = expanded ? colors.cream : colors.muted;
  return (
    <ExerciseBandSurface active={expanded}>
      <Pressable
        className="absolute inset-0"
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={name}
        onPress={onToggle}
      />
      <View
        pointerEvents="none"
        style={{ backgroundColor: expanded ? colors.cream : colors.cardSunk }}
        className="h-7 w-7 items-center justify-center rounded-full"
      >
        <Text
          className="text-[13px] font-bold"
          style={{ color: expanded ? colors.accent : colors.muted }}
        >
          {index + 1}
        </Text>
      </View>
      <View pointerEvents="box-none" className="min-w-0 flex-1 gap-0.5">
        {eyebrow ? (
          <Text
            pointerEvents="none"
            className="t-eyebrow"
            style={{ color: meta }}
          >
            {eyebrow}
          </Text>
        ) : null}
        <Pressable
          pointerEvents={onOpen ? 'auto' : 'none'}
          accessibilityRole="link"
          accessibilityLabel={t('exerciseOverview.openA11y', { name })}
          className="max-w-full self-start"
          onPress={onOpen}
        >
          <Text className="t-heading" style={{ color: ink }}>
            {name}
          </Text>
        </Pressable>
        <View
          pointerEvents="none"
          className="flex-row flex-wrap items-center gap-1"
        >
          {children}
        </View>
      </View>
      {accessory}
      <View
        pointerEvents="none"
        style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}
      >
        <ClayIcon name="chevronDown" size={17} color={meta} />
      </View>
    </ExerciseBandSurface>
  );
}

type ExerciseBandSurfaceProps = { active: boolean; children: ReactNode };
export function ExerciseBandSurface({
  active,
  children,
}: ExerciseBandSurfaceProps) {
  return (
    <View
      className="flex-row items-center gap-2 rounded-[22px] border px-3 py-2.5"
      style={[
        shadows.row,
        {
          backgroundColor: active ? colors.accent : colors.card,
          borderColor: active ? colors.accent : colors.line,
        },
      ]}
    >
      {children}
    </View>
  );
}
