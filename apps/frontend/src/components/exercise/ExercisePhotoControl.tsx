import { Image, type ImageSourcePropType, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@pumped/ui/theme/tokens';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import {
  MuscleMapThumbnail,
  muscleMapHighlights,
} from '@/components/body/MuscleMapThumbnail';

type ExercisePhotoControlProps = {
  picture: ImageSourcePropType | undefined;
  muscleGroupIds: string[];
  onPickImage: () => void;
};

export function ExercisePhotoControl({
  picture,
  muscleGroupIds,
  onPickImage,
}: ExercisePhotoControlProps) {
  const { t } = useTranslation();
  const highlights = muscleMapHighlights([{ muscleGroupIds, sets: 1 }]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(
        picture ? 'exerciseForm.changePhoto' : 'exerciseForm.addPhoto',
      )}
      className="h-[54px] w-[54px] items-center justify-center overflow-hidden rounded-[18px] border border-border-hairline bg-surface-card active:opacity-70"
      onPress={onPickImage}
    >
      {picture ? (
        <Image source={picture} className="h-full w-full" resizeMode="cover" />
      ) : highlights.length ? (
        <MuscleMapThumbnail highlights={highlights} size={50} />
      ) : (
        <ClayIcon name="camera" size={22} color={colors.ink2} />
      )}
    </Pressable>
  );
}
