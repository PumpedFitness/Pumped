import { useScrollToTop } from '@react-navigation/native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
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

import { TabBarInsetSpacer } from './TabBarInsetSpacer';
import { MuscleFilter } from './MuscleFilter';

const PREVIEW_SIZE = 3;

export type SearchGroupProps = {
  virtualized?: boolean;
  title: string;
  searchQuery: string;
  onResetScope: () => void;
  onShowAll?: () => void;
};

type SearchableLibraryProps<T> = SearchGroupProps & {
  items: T[];
  keyExtractor: (item: T) => string;
  getSearchText: (item: T) => string;
  searchItems?: (items: T[], query: string) => T[];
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
  virtualized,
  items,
  keyExtractor,
  getSearchText,
  searchItems,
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
  const matches = !query
    ? items
    : searchItems
    ? searchItems(items, query)
    : items.filter(item =>
        getSearchText(item).toLocaleLowerCase().includes(query),
      );
  const filtered = !checked.length
    ? matches
    : matches.filter(item =>
        getMuscles?.(item).some(name => checked.includes(name)),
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

  const header = (
    <View style={{ gap: itemGap }}>
      {heading}
      <MuscleFilter
        muscles={muscles}
        selected={checked}
        onChange={setSelected}
      />
    </View>
  );
  const empty =
    items.length === 0 ? (
      <EmptyLibrary tk={tk} onCreate={onCreate} />
    ) : (
      defaultNoMatch
    );
  if (virtualized) {
    return (
      <LibraryResults
        items={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        header={header}
        empty={empty}
        itemGap={itemGap}
        query={query}
        selected={selected}
      />
    );
  }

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
      : empty;

  return (
    <View style={{ gap: itemGap }}>
      {header}
      {list}
    </View>
  );
}

type LibraryResultsProps<T> = Pick<
  SearchableLibraryProps<T>,
  'items' | 'keyExtractor' | 'renderItem'
> & {
  header: React.ReactElement;
  empty: React.ReactElement;
  itemGap: number;
  query: string;
  selected: string[];
};

function LibraryResults<T>({
  items,
  keyExtractor,
  renderItem,
  header,
  empty,
  itemGap,
  query,
  selected,
}: LibraryResultsProps<T>) {
  const ref = useRef<FlatList<T>>(null);
  useScrollToTop(ref);
  useEffect(() => {
    ref.current?.scrollToOffset({ offset: 0, animated: false });
  }, [query, selected]);
  return (
    <FlatList
      ref={ref}
      data={items}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => <>{renderItem(item)}</>}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={TabBarInsetSpacer}
      contentContainerClassName="px-5 pb-8"
      contentContainerStyle={{ gap: itemGap }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      initialNumToRender={8}
      maxToRenderPerBatch={5}
      windowSize={5}
    />
  );
}

type EmptyLibraryProps = { tk: (key: string) => string; onCreate: () => void };
function EmptyLibrary({ tk, onCreate }: EmptyLibraryProps) {
  return (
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
}
