import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SettingsSection } from '@pumped/ui/clay/SettingsSection';
import { ListRow } from '@pumped/ui/clay/ListRow';
import { SegmentedControl } from '@pumped/ui/clay/SegmentedControl';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
import type { WeightUnit } from '@/data/local/schema/userProfile';
import { useAppSettingsStore } from '@/stores/appSettingsStore';
import { LanguageSwitcher } from './LanguageSwitcher';

export function PreferenceSettings() {
  const { t } = useTranslation();
  const weightUnit = useAppSettingsStore(state => state.weightUnit);
  const setWeightUnit = useAppSettingsStore(state => state.setWeightUnit);

  return (
    <SettingsSection label={t('profile.sections.preferences')}>
      <ListRow
        icon={<ClayIcon name="settings" size={18} color={colors.accent} />}
        label={t('profile.units')}
        paddingVertical={10}
        trailing={
          <View className="w-40">
            <SegmentedControl
              options={[
                { value: 'kg', label: 'kg' },
                { value: 'lbs', label: 'lbs' },
              ]}
              value={weightUnit}
              onChange={value => setWeightUnit(value as WeightUnit)}
            />
          </View>
        }
      />
      <ListRow
        icon={<ClayIcon name="swap" size={18} color={colors.accent} />}
        label={t('settings.language')}
        paddingVertical={10}
        trailing={
          <View className="w-40 items-end">
            <LanguageSwitcher compact />
          </View>
        }
      />
    </SettingsSection>
  );
}
