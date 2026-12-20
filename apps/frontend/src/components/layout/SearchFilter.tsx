import { useState, useRef } from 'react';
import {
  Keyboard,
  Pressable,
  Modal,
  View,
  Text,
  useWindowDimensions,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MuscleFilterPanel } from './MuscleFilterPanel';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors, shadows } from '@pumped/ui/theme/tokens';

type SearchFilterProps = {
  label?: string;
  testID?: string;
  options: { value: string; label: string }[];
  value: string | string[];
  onChange: (value: string) => void;
};

function selectionSummary({
  value,
  options,
}: Pick<SearchFilterProps, 'options' | 'value'>) {
  const multiple = Array.isArray(value);
  const checked = multiple ? value : [value];
  const active = multiple ? value.length > 0 : value !== 'all';
  const selected = options
    .filter(option => checked.includes(option.value))
    .map(option => option.label)
    .join(', ');
  return { active, selected };
}

export function SearchFilter({
  options,
  value,
  onChange,
  label,
  testID = 'search-filter',
}: SearchFilterProps) {
  const { t } = useTranslation();

  const trigger = useRef<View>(null);
  const [anchor, setAnchor] = useState<{ right: number; top: number } | null>(
    null,
  );
  const { width, height } = useWindowDimensions();
  const close = () => setAnchor(null);
  const multiple = Array.isArray(value);
  const { active, selected } = selectionSummary({ value, options });
  const menuWidth = multiple ? Math.min(width - 40, 460) : 204;
  return (
    <>
      <Pressable
        ref={trigger}
        accessibilityState={{ expanded: !!anchor }}
        onPress={() => {
          Keyboard.dismiss();
          trigger.current?.measure((_left, _top, w, h, x, y) =>
            setAnchor({
              right: Math.min(
                width - menuWidth - 8,
                Math.max(8, width - x - w),
              ),
              top: Math.max(
                8,
                Math.min(y + h + 8, height - (multiple ? 300 : 200)),
              ),
            }),
          );
        }}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label ?? t('common.filterCategory')}
        accessibilityValue={{
          text: selected,
        }}
        className={`${
          label ? 'flex-row gap-2 min-h-10 px-3 flex-1' : 'h-[52px] w-[52px]'
        } items-center justify-center rounded-full ${
          active ? 'bg-moss' : 'bg-surface-card'
        }`}
        style={shadows.row}
      >
        {label && (
          <Text
            numberOfLines={1}
            className={`shrink text-[13px] font-semibold ${
              active ? 'text-cream' : 'text-foreground'
            }`}
          >
            {active ? selected : label}
          </Text>
        )}
        <ClayIcon
          name={label ? 'chevronDown' : 'filter'}
          size={label ? 15 : 22}
          color={active ? colors.cream : colors.ink}
        />
      </Pressable>
      {anchor && (
        <Modal visible transparent statusBarTranslucent onRequestClose={close}>
          <Pressable
            accessible={false}
            className="absolute inset-0"
            onPress={close}
          />
          <View
            className="absolute rounded-[20px] border border-border-hairline bg-surface-card p-1.5"
            style={[
              shadows.card,
              {
                ...anchor,
                width: menuWidth,
                maxHeight: height - anchor.top - 24,
              },
            ]}
          >
            {multiple ? (
              <MuscleFilterPanel
                options={options}
                selected={value}
                onToggle={onChange}
                onDone={close}
                height={Math.min(520, height - anchor.top - 44)}
              />
            ) : (
              <CategoryChoices
                options={options}
                value={value}
                onChange={choice => {
                  close();
                  onChange(choice);
                }}
              />
            )}
          </View>
        </Modal>
      )}
    </>
  );
}

type CategoryChoicesProps = Pick<SearchFilterProps, 'options' | 'onChange'> & {
  value: string;
};
function CategoryChoices({ options, value, onChange }: CategoryChoicesProps) {
  return (
    <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
      {options.map(option => (
        <Pressable
          accessibilityRole="menuitem"
          key={option.value}
          testID={`filter-${option.value}`}
          accessibilityState={{ selected: option.value === value }}
          onPress={() => {
            onChange(option.value);
          }}
          className={
            option.value === value
              ? 'flex-row items-center px-3 min-h-12 rounded-[14px] bg-surface-sunk'
              : 'flex-row items-center px-3 min-h-12 rounded-[14px]'
          }
        >
          <Text className="flex-1 text-[15px] font-semibold text-foreground">
            {option.label}
          </Text>
          {option.value === value && (
            <ClayIcon name="check" size={18} color={colors.ink} />
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}
