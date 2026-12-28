import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SearchFilter } from './SearchFilter';

type MuscleFilterProps = {
  muscles: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
};

export function MuscleFilter({
  muscles,
  selected,
  onChange,
}: MuscleFilterProps) {
  const { t } = useTranslation();
  if (!muscles.length) return null;
  return (
    <View className="flex-row gap-2">
      <SearchFilter
        label={t('common.filterMuscle')}
        testID="filter-by-muscle"
        value={selected}
        options={[
          { value: 'all', label: t('common.searchAll') },
          ...muscles.map(name => ({ value: name, label: name })),
        ]}
        onChange={choice =>
          onChange(
            choice === 'all'
              ? []
              : selected.includes(choice)
              ? selected.filter(name => name !== choice)
              : [...selected, choice],
          )
        }
      />
    </View>
  );
}
