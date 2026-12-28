import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { shadows } from '@pumped/ui/theme/tokens';
import { BODY_HIGHLIGHTER_MUSCLE_GROUPS } from '@/components/body';
import { MuscleFilterPanel } from '@/components/layout/MuscleFilterPanel';

const options = BODY_HIGHLIGHTER_MUSCLE_GROUPS.map(({ name }) => ({
  value: name,
  label: name,
}));

type ExerciseMusclePickerProps = {
  selected: string[];
  onToggle: (name: string) => void;
  onClose: () => void;
};

export function ExerciseMusclePicker({
  selected,
  onToggle,
  onClose,
}: ExerciseMusclePickerProps) {
  const { height } = useWindowDimensions();
  const { t } = useTranslation();
  return (
    <Modal transparent statusBarTranslucent onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center px-5">
        <Pressable
          accessible={false}
          className="absolute inset-0 bg-black/30"
          onPress={onClose}
        />
        <View
          className="w-full max-w-[460px] rounded-[20px] border border-border-hairline bg-surface-card p-1.5"
          style={shadows.card}
        >
          <MuscleFilterPanel
            options={options}
            selected={selected}
            onToggle={onToggle}
            onDone={onClose}
            resetLabel={t('common.clear')}
            height={Math.min(520, height - 96)}
          />
        </View>
      </View>
    </Modal>
  );
}
