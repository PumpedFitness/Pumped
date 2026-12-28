import type { BodyPartHighlight } from '@/components/body';
import { MuscleMapThumbnail } from '@/components/body/MuscleMapThumbnail';
import { Image, View } from 'react-native';
import type { WorkoutTemplateColor } from '@/data/local/enums';
import { ClayIcon, type IconName } from '@pumped/ui/icons/ClayIcon';
import { getWorkoutTemplateColor } from './workoutTemplatePresentation';

type WorkoutAvatarProps = {
  picture: string | null;
  icon: IconName | null;
  /** Snapshotted/template color; null falls back to the default accent. */
  color: WorkoutTemplateColor | null;
  size: number;
  radius?: number;
  highlights?: readonly BodyPartHighlight[];
};

function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// A workout uses its chosen media or a generated muscle map.
export function WorkoutAvatar({
  picture,
  icon,
  color,
  size,
  radius,
  highlights,
}: WorkoutAvatarProps) {
  const borderRadius = radius ?? Math.round(size * 0.34);

  if (picture) {
    return (
      <Image
        source={{ uri: picture }}
        style={{ width: size, height: size, borderRadius }}
      />
    );
  }

  const hex = getWorkoutTemplateColor(color ?? 'TERRACOTTA').hex;
  return (
    <View
      className="items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius,
        backgroundColor: withAlpha(hex, 0.16),
      }}
    >
      {icon || !highlights ? (
        <ClayIcon
          name={icon ?? 'dumbbell'}
          size={Math.round(size * 0.46)}
          color={hex}
        />
      ) : (
        <MuscleMapThumbnail highlights={highlights} size={size} />
      )}
    </View>
  );
}
