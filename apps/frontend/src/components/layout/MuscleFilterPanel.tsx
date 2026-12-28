import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BODY_HIGHLIGHTER_MUSCLE_GROUPS,
  BodyPartHighlighter,
} from '@/components/body';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';

type MuscleFilterPanelProps = {
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
  onDone: () => void;
  height: number;
  resetLabel?: string;
};

const sections = ['upper', 'arms', 'lower'] as const;

function sectionFor(key: string) {
  if (['biceps', 'triceps', 'forearms'].includes(key)) return 'arms';
  if (['adductors', 'calves', 'glutes', 'hamstrings', 'quads'].includes(key))
    return 'lower';
  return 'upper';
}

export function MuscleFilterPanel({
  options,
  selected,
  onToggle,
  onDone,
  height,
  resetLabel,
}: MuscleFilterPanelProps) {
  const { t } = useTranslation();
  const muscles = BODY_HIGHLIGHTER_MUSCLE_GROUPS.filter(group =>
    options.some(option => option.value === group.name),
  );
  const highlights = muscles
    .filter(group => selected.includes(group.name))
    .flatMap(group =>
      group.bodyParts.map(part => ({ part, color: colors.accent })),
    );
  // Each mannequin is 400 points tall at scale 1. Reserve space for the footer.
  const scale = Math.max(0.1, Math.min(0.52, (height - 84) / 800));
  return (
    <View style={{ height }}>
      <View className="flex-1 flex-row gap-2">
        <View
          className="w-[40%] items-center justify-evenly rounded-[16px] bg-surface-sunk"
          pointerEvents="none"
        >
          {(['front', 'back'] as const).map(view => (
            <BodyPartHighlighter
              key={view}
              view={view}
              highlights={highlights}
              scale={scale}
              defaultFill={colors.card}
              border={colors.line}
            />
          ))}
        </View>
        <ScrollView
          className="flex-1"
          contentContainerClassName="pb-2 pr-1"
          keyboardShouldPersistTaps="handled"
        >
          {sections.map(section => {
            const rows = muscles.filter(
              group => sectionFor(group.key) === section,
            );
            if (!rows.length) return null;
            return (
              <View key={section}>
                <Text
                  accessibilityRole="header"
                  className="t-eyebrow text-muted px-2.5 pt-3 pb-1"
                >
                  {t(`common.muscleSections.${section}`)}
                </Text>
                {rows.map(({ name }) => {
                  const checked = selected.includes(name);
                  return (
                    <Pressable
                      key={name}
                      testID={`filter-${name}`}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                      onPress={() => onToggle(name)}
                      className={`flex-row min-h-11 items-center gap-1 px-2.5 rounded-[14px] ${
                        checked ? 'bg-accent-soft' : 'active:bg-surface-sunk'
                      }`}
                    >
                      <Text className="text-[14px] flex-1 text-foreground font-semibold">
                        {name}
                      </Text>
                      <View
                        className={`h-5 w-5 rounded-[7px] items-center justify-center ${
                          checked ? 'bg-accent' : 'border border-border-soft'
                        }`}
                      >
                        {checked && (
                          <ClayIcon
                            name="check"
                            size={14}
                            color={colors.onInk}
                            stroke={2.5}
                          />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </View>
      <View className="flex-row gap-2 pt-2">
        <Pressable
          testID="filter-all"
          accessibilityRole="button"
          onPress={() => onToggle('all')}
          className="flex-1 min-h-11 items-center justify-center rounded-full bg-surface-sunk"
        >
          <Text className="t-label text-foreground">
            {resetLabel ?? t('common.searchAll')}
          </Text>
        </Pressable>
        <Pressable
          testID="muscle-filter-done"
          accessibilityRole="button"
          onPress={onDone}
          className="flex-1 min-h-11 items-center justify-center rounded-full bg-moss"
        >
          <Text className="t-label text-cream">
            {t('common.done')}
            {selected.length ? ` (${selected.length})` : ''}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
