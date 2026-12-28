import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SwipeToDelete } from '@pumped/ui/clay/SwipeToDelete';
import { ExerciseBand } from '@/components/exercise/ExerciseBand';
import { colors } from '@pumped/ui/theme/tokens';
import { TemplateSetTable } from '@/components/exercise/set-table';
import { useSetTypeLibrary } from '@/hooks/useSetTypeLibrary';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useTemplateEditor } from '@/components/workout/template-editor/templateEditorContext';
import type { EditorExercise } from '@/components/workout/template-editor/useEditorExercises';
import {
  createDraftSet,
  duplicateLastSet,
} from '@/components/workout/template-editor/useWorkoutTemplateEditorDraft';

type ExerciseEditorCardProps = {
  exercise: EditorExercise;
  index: number;
  /** Drag handle for a standalone exercise; the ▲/▼ controls for a superset
   *  member, whose whole block is dragged as one instead. */
  headerAccessory?: ReactNode;
};

export function ExerciseEditorCard({
  exercise,
  index,
  headerAccessory,
}: ExerciseEditorCardProps) {
  const { t } = useTranslation();
  const { openExerciseOverview, removeExercise, updateExercise } =
    useTemplateEditor();
  const {
    options: setTypeOptions,
    byId: setTypesById,
    createSetType,
  } = useSetTypeLibrary();
  const { profile } = useUserProfile();

  const [expanded, setExpanded] = useState(index === 0);
  return (
    <SwipeToDelete
      onDelete={() => removeExercise(exercise.exerciseId)}
      borderRadius={22}
    >
      <View className="w-full gap-2 bg-background">
        <ExerciseBand
          index={index}
          name={exercise.name}
          expanded={expanded}
          onToggle={() => setExpanded(value => !value)}
          onOpen={() => openExerciseOverview(exercise)}
          accessory={
            <View className="rounded-full bg-surface-card">
              {headerAccessory}
            </View>
          }
        >
          <Text
            className="text-[12px] font-medium"
            style={{ color: expanded ? colors.cream : colors.muted }}
          >
            {exercise.setSummary || t('templateEditor.exercises.noSets')}
          </Text>
        </ExerciseBand>
        {expanded ? (
          <>
            {exercise.goal ? (
              <Text className="t-caption px-2">{exercise.goal}</Text>
            ) : null}
            <TemplateSetTable
              sets={exercise.sets}
              setTypeOptions={setTypeOptions}
              setTypesById={setTypesById}
              weightUnit={profile.weightUnit}
              onCreateSetType={createSetType}
              onAddSet={() =>
                updateExercise(exercise.exerciseId, current => ({
                  ...current,
                  sets: [...current.sets, createDraftSet()],
                }))
              }
              onDuplicateSet={() =>
                updateExercise(exercise.exerciseId, current => ({
                  ...current,
                  sets: duplicateLastSet(current.sets),
                }))
              }
              onChangeSet={(index, set) =>
                updateExercise(exercise.exerciseId, current => ({
                  ...current,
                  sets: current.sets.map((candidate, candidateIndex) =>
                    candidateIndex === index ? set : candidate,
                  ),
                }))
              }
              onRemoveSet={index =>
                updateExercise(exercise.exerciseId, current => ({
                  ...current,
                  sets:
                    current.sets.length > 1
                      ? current.sets.filter(
                          (_, candidateIndex) => candidateIndex !== index,
                        )
                      : current.sets,
                }))
              }
            />
          </>
        ) : null}
      </View>
    </SwipeToDelete>
  );
}
