import {
  useNavigation,
  useRoute,
  useFocusEffect,
  useScrollToTop,
} from '@react-navigation/native';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SearchFilter } from './SearchFilter';
import { SearchInput } from '@pumped/ui/forms/SearchInput';
import { TabBarInsetSpacer } from './TabBarInsetSpacer';
import type { SearchGroupProps } from './SearchableLibrary';

type GroupedSearchProps = {
  resetOnTabChange?: boolean;
  placeholder: string;
  groups: {
    value: string;
    label: string;
    component: ComponentType<SearchGroupProps>;
  }[];
  header?: (select: (value: string) => void) => ReactNode;
};

export function GroupedSearch({
  resetOnTabChange,
  placeholder,
  groups,
  header,
}: GroupedSearchProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all');
  // Keep the search anchored even when a short result list would otherwise
  // force the scroll view back into the active program overview.
  const [viewportHeight, setViewportHeight] = useState(0);
  const [controlsHeight, setControlsHeight] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const searchTop = useRef(0);
  useScrollToTop(scroll);
  const hasOverview = !!header;
  useFocusEffect(
    useCallback(() => {
      if (hasOverview) scroll.current?.scrollTo({ y: 0, animated: false });
    }, [hasOverview]),
  );

  const navigation = useNavigation();
  const route = useRoute();
  useEffect(() => {
    if (!resetOnTabChange) return;
    // A detail screen can blur the tab too. Reset only on a tab index change.
    return navigation.addListener('state', event => {
      const { routes, index } = event.data.state;
      if (routes[index]?.key === route.key) return;
      setQuery('');
      setScope('all');
      scroll.current?.scrollTo({ y: 0, animated: false });
    });
  }, [navigation, resetOnTabChange, route.key]);

  const revealResults = () =>
    scroll.current?.scrollTo({ y: searchTop.current, animated: false });
  const select = (value: string) => {
    setScope(value);
    revealResults();
  };

  const controls = (
    <View
      className="bg-background flex-row px-5 pt-4 pb-3 gap-3"
      onLayout={
        header
          ? event => setControlsHeight(event.nativeEvent.layout.height)
          : undefined
      }
      onFocus={revealResults}
    >
      <View className="flex-1">
        <SearchInput
          placeholder={placeholder}
          accessibilityLabel={placeholder}
          value={query}
          onChangeText={value => {
            setQuery(value);
            revealResults();
          }}
        />
      </View>
      <SearchFilter
        options={[
          { value: 'all', label: t('common.searchAll') },
          ...groups.map(({ value, label }) => ({ value, label })),
        ]}
        value={scope}
        onChange={select}
      />
    </View>
  );

  // Without a scrolling overview the selected category owns its scroll view.
  // Keep the search field mounted across scope changes so it retains focus.
  const selected = !header && groups.find(group => group.value === scope);
  const SelectedGroup = selected && selected.component;
  return (
    <View className="flex-1">
      {!header && controls}
      {selected && SelectedGroup ? (
        <SelectedGroup
          title={selected.label}
          searchQuery={query}
          onResetScope={() => select('all')}
          virtualized
        />
      ) : (
        <ScrollView
          ref={scroll}
          onLayout={
            header
              ? event => setViewportHeight(event.nativeEvent.layout.height)
              : undefined
          }
          className="flex-1"
          stickyHeaderIndices={header ? [1] : undefined}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {header ? (
            <View
              onLayout={event => {
                searchTop.current = event.nativeEvent.layout.height;
              }}
            >
              {header(select)}
            </View>
          ) : null}
          {header ? controls : null}
          <View
            className="gap-6 px-5 pb-8"
            style={{ minHeight: Math.max(0, viewportHeight - controlsHeight) }}
          >
            {groups.map(({ value, label, component: Group }) =>
              scope === 'all' || scope === value ? (
                <View key={value}>
                  <Group
                    title={label}
                    searchQuery={query}
                    onShowAll={
                      scope === 'all' ? () => select(value) : undefined
                    }
                    onResetScope={() => select('all')}
                  />
                </View>
              ) : null,
            )}
          </View>
          <TabBarInsetSpacer />
        </ScrollView>
      )}
    </View>
  );
}
