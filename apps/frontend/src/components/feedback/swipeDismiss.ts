import { Gesture } from 'react-native-gesture-handler';
import {
  type SharedValue,
  Easing,
  Extrapolation,
  interpolate,
  withTiming,
} from 'react-native-reanimated';
import { motion } from '@pumped/ui/theme/tokens';
export function swipeDismiss(
  translateY: SharedValue<number>,
  opacity: SharedValue<number>,
  distance: number,
  velocity: number,
  onDismiss: () => void,
) {
  return (
    Gesture.Pan()
      // Only a deliberate downward drag grabs the gesture, so the Undo tap and
      // any underlying scroll keep working.
      .activeOffsetY(8)
      .failOffsetY(-8)
      .onUpdate(event => {
        'worklet';
        translateY.value = Math.max(0, event.translationY);
        opacity.value = interpolate(
          translateY.value,
          [0, distance * 2],
          [1, 0.35],
          Extrapolation.CLAMP,
        );
      })
      .onEnd(event => {
        'worklet';
        if (event.translationY > distance || event.velocityY > velocity) {
          onDismiss();
          return;
        }
        // Not far enough — settle back to rest.
        translateY.value = withTiming(0, {
          duration: motion.fast,
          easing: Easing.out(Easing.cubic),
        });
        opacity.value = withTiming(1, { duration: motion.fast });
      })
  );
}
