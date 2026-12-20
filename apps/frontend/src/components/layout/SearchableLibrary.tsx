import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  FadeIn,
  LinearTransition,
  SlideOutLeft,
} from 'react-native-reanimated';
import { Button } from 'heroui-native';
import { EmptyState } from '@pumped/ui/clay/EmptyState';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors, motion } from '@pumped/ui/theme/tokens';

import { SearchFilter } from './SearchFilter';

const PREVIEW_SIZE = 3;

export type SearchGroupProps = {
  title: string;
  searchQuery: string;
  onResetScope: () => void;
  onShowAll?: () => void;
};

type SearchableLibraryProps<T> = SearchGroupProps & {
  items: T[];
  keyExtractor: (item: T) => string;
  getSearchText: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onCreate: () => void;
  namespace: string;
  createTestID?: string;
  getMuscles?: (item: T) => string[];
  /** Vertical spacing between list rows. */
  itemGap?: number;
};

const DEFAULT_ITEM_GAP = 12;

export function SearchableLibrary<T>({
  items,
  keyExtractor,
  getSearchText,
  renderItem,
  onCreate,
  namespace,
  createTestID,
  title,
  searchQuery,
  onShowAll,
  onResetScope,
  getMuscles,
  itemGap = DEFAULT_ITEM_GAP,
}: SearchableLibraryProps<T>) {
  const { t } = useTranslation();

  const [selected, setSelected] = useState<string[]>([]);
  const muscles =
    !onShowAll && getMuscles
      ? [...new Set(items.flatMap(getMuscles))].sort((a, b) =>
          a.localeCompare(b),
        )
      : [];
  const checked = selected.filter(name => muscles.includes(name));
  // The namespace is a runtime value, so each composed key is asserted valid.
  const tk = (sub: string): string => t(`${namespace}.${sub}` as never);

  const query = searchQuery.trim().toLocaleLowerCase();
  const filtered = items.filter(
    item =>
      (!query || getSearchText(item).toLocaleLowerCase().includes(query)) &&
      (!checked.length ||
        getMuscles?.(item).some(name => checked.includes(name))),
  );
  const defaultEmpty = (
    <EmptyState
      className="bg-surface-card"
      bodyClassName="max-w-64"
      title={tk('empty.title')}
      body={tk('empty.body')}
      action={
        <Button
          className="rounded-full"
          variant="secondary"
          feedbackVariant="scale"
          onPress={onCreate}
        >
          <Button.Label>{tk('empty.createCta')}</Button.Label>
        </Button>
      }
    />
  );

  const defaultNoMatch = (
    <EmptyState
      className="bg-surface-card"
      bodyClassName="max-w-64"
      title={tk('noMatch.title')}
      body={tk('noMatch.body')}
    />
  );

  const visible = onShowAll ? filtered.slice(0, PREVIEW_SIZE) : filtered;
  const heading = (
    <View className="flex-row items-center gap-3">
      <Text accessibilityRole="header" className="t-heading flex-1">
        {title} <Text className="t-caption text-muted">{filtered.length}</Text>
      </Text>

      <Pressable
        accessibilityRole="button"
        testID={`${createTestID}-scope`}
        onPress={() => {
          setSelected([]);
          (onShowAll ?? onResetScope)();
        }}
        hitSlop={6}
      >
        <Text className="t-label text-muted">
          {onShowAll ? t('common.showAllResults') : t('common.allCategories')}
        </Text>
      </Pressable>
      <Button
        accessibilityLabel={tk('createA11y')}
        testID={createTestID}
        className="h-10 w-10 rounded-full bg-accent p-0"
        feedbackVariant="scale"
        onPress={onCreate}
      >
        <ClayIcon name="plus" size={20} color={colors.onInk} />
      </Button>
    </View>
  );

  const list =
    filtered.length > 0
      ? visible.map(item => (
          // One fluid removal: a deleted row keeps sliding off to the left
          // (continuing the swipe), while the siblings glide up to close the gap
          // over the same window — so the swipe, the slide-off, and the collapse
          // read as a single motion. Durations/easing are matched on purpose.
          <Animated.View
            key={keyExtractor(item)}
            layout={LinearTransition.duration(motion.base).easing(
              Easing.inOut(Easing.cubic),
            )}
            entering={FadeIn.duration(motion.fast)}
            exiting={SlideOutLeft.duration(motion.base).easing(
              Easing.in(Easing.cubic),
            )}
          >
            {renderItem(item)}
          </Animated.View>
        ))
      : items.length === 0
      ? defaultEmpty
      : defaultNoMatch;

  return (
    <View style={{ gap: itemGap }}>
      {heading}
      {muscles.length > 0 && (
        <View className="flex-row gap-2">
          <SearchFilter
            label={t('common.filterMuscle')}
            testID="filter-by-muscle"
            value={checked}
            options={[
              { value: 'all', label: t('common.searchAll') },
              ...muscles.map(name => ({ value: name, label: name })),
            ]}
            onChange={choice =>
              setSelected(
                choice === 'all'
                  ? []
                  : checked.includes(choice)
                  ? checked.filter(name => name !== choice)
                  : [...checked, choice],
              )
            }
          />
        </View>
      )}
      {list}
    </View>
  );
}
