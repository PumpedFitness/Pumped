import { standardMedia } from '@/data/local/seed/standardExercises';
import { useState } from 'react';
import { Input } from 'heroui-native';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@pumped/ui/clay/Button';
import { LibraryPicker } from '@pumped/ui/forms/LibraryPicker';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { LabeledField } from './LabeledField';
import { ExerciseMusclePicker } from './ExerciseMusclePicker';
import { ExercisePhotoControl } from './ExercisePhotoControl';
import { ExerciseClassificationRow } from './ExerciseClassificationRow';
import { useExerciseDraft, type ExerciseToEdit } from './useExerciseDraft';

type FormFooterProps = {
  saveDisabled: boolean;
  saveLabel: string;
  onSave: () => void;
};

function FormFooter({ saveDisabled, saveLabel, onSave }: FormFooterProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="px-5 pt-3 border-t border-border-hairline bg-background"
      // Keep the save button clear of the system navigation bar — the screen
      // draws edge-to-edge, and a button under the (translucent) bar looks
      // tappable but the bar consumes the touches.
      style={{ paddingBottom: Math.max(insets.bottom + 8, 20) }}
    >
      <Button
        testID="exercise-form-save"
        variant="primary"
        size="lg"
        block
        disabled={saveDisabled}
        onPress={onSave}
      >
        {saveLabel}
      </Button>
    </View>
  );
}

type ExerciseFormProps = {
  exercise?: ExerciseToEdit;
  onCancel: () => void;
  onSaved: (exerciseId: string) => void;
};

export function ExerciseForm({
  exercise,
  onCancel,
  onSaved,
}: ExerciseFormProps) {
  const { t } = useTranslation();
  const isEditing = !!exercise;
  const {
    name,
    setName,
    description,
    setDescription,
    howTo,
    setHowTo,
    picture,
    typeId,
    setTypeId,
    muscleGroupIds,
    setMuscleGroupIds,
    allTypes,
    allMuscleGroups,
    selectedType,
    selectedMgNames,
    pickImage,
    handleCreateType,
    handleSave,
  } = useExerciseDraft(exercise, onSaved);

  const [typePickerVisible, setTypePickerVisible] = useState(false);
  const [mgPickerVisible, setMgPickerVisible] = useState(false);
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
    >
      <ScreenHeader
        title={
          isEditing ? t('exerciseForm.editTitle') : t('exerciseForm.newTitle')
        }
        backAccessibilityLabel={t('common.cancel')}
        onBack={onCancel}
      />

      <ScrollView
        contentContainerClassName="gap-6 px-5 py-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-3">
          <Text className="t-eyebrow">{t('exerciseForm.nameLabel')}</Text>
          <View className="flex-row items-center gap-2">
            <Input
              accessibilityLabel={t('exerciseForm.nameLabel')}
              className="h-[54px] flex-1 rounded-[18px] border-border-hairline bg-surface-card px-4 text-foreground"
              placeholder={t('exerciseForm.namePlaceholder')}
              value={name}
              onChangeText={setName}
            />
            <ExercisePhotoControl
              muscleGroupIds={muscleGroupIds}
              picture={
                picture
                  ? { uri: picture }
                  : exercise && standardMedia(exercise)?.thumbnail
              }
              onPickImage={() => {
                Keyboard.dismiss();
                void pickImage();
              }}
            />
          </View>
        </View>

        <View className="gap-3">
          <Text className="t-eyebrow">{t('exerciseForm.classification')}</Text>
          <View className="overflow-hidden rounded-[18px] border border-border-hairline bg-surface-card">
            <ExerciseClassificationRow
              icon="dumbbell"
              label={t('exerciseForm.equipmentType')}
              value={selectedType?.name}
              placeholder={t('exerciseForm.equipmentPlaceholder')}
              onPress={() => {
                Keyboard.dismiss();
                setTypePickerVisible(true);
              }}
            />
            <View className="mx-4 h-px bg-border-hairline" />
            <ExerciseClassificationRow
              icon="user"
              label={t('exerciseForm.muscleGroupsLabel')}
              value={selectedMgNames.join(', ') || undefined}
              placeholder={t('exerciseForm.muscleGroupsPlaceholder')}
              onPress={() => {
                Keyboard.dismiss();
                setMgPickerVisible(true);
              }}
            />
          </View>
        </View>

        <LabeledField
          label={t('exerciseForm.descriptionLabel')}
          value={description}
          onChangeText={setDescription}
          placeholder={t('exerciseForm.descriptionPlaceholder')}
        />
        <LabeledField
          label={t('exerciseForm.howToLabel')}
          value={howTo}
          onChangeText={setHowTo}
          placeholder={t('exerciseForm.howToPlaceholder')}
        />
      </ScrollView>

      <FormFooter
        saveDisabled={!name.trim()}
        saveLabel={
          isEditing
            ? t('exerciseForm.saveChanges')
            : t('exerciseForm.addExercise')
        }
        onSave={handleSave}
      />

      <LibraryPicker
        visible={typePickerVisible}
        title={t('exerciseForm.equipmentType')}
        items={allTypes}
        selectedIds={typeId ? [typeId] : []}
        onClose={() => setTypePickerVisible(false)}
        onChange={ids => setTypeId(ids[0] ?? null)}
        onCreate={handleCreateType}
      />

      {mgPickerVisible && (
        <ExerciseMusclePicker
          selected={selectedMgNames}
          onClose={() => setMgPickerVisible(false)}
          onToggle={name => {
            const group = allMuscleGroups.find(item => item.name === name);
            if (name === 'all') setMuscleGroupIds([]);
            else if (group) {
              setMuscleGroupIds(ids =>
                ids.includes(group.id)
                  ? ids.filter(id => id !== group.id)
                  : [...ids, group.id],
              );
            }
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
}
