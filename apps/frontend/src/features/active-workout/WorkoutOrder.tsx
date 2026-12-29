import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';
import { useCurrentWorkoutStore } from '@/stores/currentWorkoutStore';
import type { SessionBlock } from './sessionBlocks';
import { ROW_HEIGHT, workoutDrop } from './workoutDrop';

type WorkoutOrderProps = {
  blocks: SessionBlock[];
  nameFor: (id: string) => string;
  onDone: () => void;
};

function useOrderDrag(count: number) {
  const change = useCurrentWorkoutStore(s => s.changeBlocks);
  const scroll = useRef<ScrollView>(null);
  const viewport = useRef(0);
  const scrollY = useRef(0);
  const [drag, setDrag] = useState<{ from: number; offset: number } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  function stop() {
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
  }
  useEffect(() => stop, []);
  const handles = useMemo(
    () =>
      Array.from({ length: count }, (_, from) => {
        let start = 0;
        let delta = 0;
        const update = () =>
          setDrag({ from, offset: delta + scrollY.current - start });
        const tick = () => {
          const y = (from + 0.5) * ROW_HEIGHT + delta - start;
          const speed = y < 40 ? -9 : y > viewport.current - 40 ? 9 : 0;
          const max = Math.max(0, count * ROW_HEIGHT - viewport.current);
          const next = Math.max(0, Math.min(max, scrollY.current + speed));
          if (next === scrollY.current) return;
          scrollY.current = next;
          scroll.current?.scrollTo({ y: next, animated: false });
          update();
        };
        return PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onPanResponderTerminationRequest: () => false,
          onPanResponderGrant: () => {
            start = scrollY.current;
            delta = 0;
            update();
            stop();
            timer.current = setInterval(tick, 24);
          },
          onPanResponderMove: (_, gesture) => {
            delta = gesture.dy;
            update();
          },
          onPanResponderRelease: () => {
            stop();
            const drop = workoutDrop(
              from,
              delta + scrollY.current - start,
              count,
            );
            setDrag(null);
            if (drop) change(drop);
          },
          onPanResponderTerminate: () => {
            stop();
            setDrag(null);
          },
        }).panHandlers;
      }),
    [change, count],
  );
  return { scroll, scrollY, viewport, drag, handles };
}

function orderBorder(active: boolean, combine: boolean) {
  return active || combine ? colors.accent : colors.line;
}
export function WorkoutOrder({ blocks, nameFor, onDone }: WorkoutOrderProps) {
  const { t } = useTranslation();
  const change = useCurrentWorkoutStore(s => s.changeBlocks);
  const { scroll, viewport, scrollY, drag, handles } = useOrderDrag(
    blocks.length,
  );
  const drop = drag && workoutDrop(drag.from, drag.offset, blocks.length);
  return (
    <View className="flex-1 px-4">
      <View className="flex-row items-center justify-between">
        <Text className="t-heading">{t('currentWorkout.arrange')}</Text>
        <Pressable
          onPress={onDone}
          accessibilityRole="button"
          className="min-h-11 justify-center px-2"
        >
          <Text className="t-label text-accent">{t('common.done')}</Text>
        </Pressable>
      </View>
      <Text className="t-caption mb-3">{t('currentWorkout.arrangeHint')}</Text>
      <ScrollView
        ref={scroll}
        scrollEnabled={!drag}
        removeClippedSubviews={false}
        onLayout={e => {
          viewport.current = e.nativeEvent.layout.height;
        }}
        onScroll={e => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        {blocks.map((block, index) => {
          const active = drag?.from === index;
          const combine = drop?.kind === 'combine' && drop.to === index;
          const members =
            block.kind === 'single' ? [block.exercise] : block.exercises;
          const name = members
            .map(member => nameFor(member.exerciseId))
            .join(' · ');
          return (
            <View
              key={block.id}
              style={{
                height: ROW_HEIGHT,
                zIndex: active ? 2 : 0,
                transform: [{ translateY: active ? drag.offset : 0 }],
              }}
              className="py-1"
            >
              <View
                className="flex-1 flex-row items-center gap-2 rounded-[20px] pr-3 border"
                style={{
                  backgroundColor: combine ? colors.accentSoft : colors.card,
                  borderColor: orderBorder(active, combine),
                  opacity: active ? 0.68 : 1,
                }}
              >
                <View
                  {...handles[index]}
                  testID={`drag-exercise-${index}`}
                  className="h-full w-16 flex-row items-center justify-center gap-1"
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel={name}
                  accessibilityActions={[
                    { name: 'increment' },
                    { name: 'decrement' },
                  ]}
                  onAccessibilityAction={e =>
                    change({
                      kind: 'move',
                      from: index,
                      to:
                        index +
                        (e.nativeEvent.actionName === 'increment' ? 1 : -1),
                    })
                  }
                >
                  <ClayIcon name="drag" size={18} color={colors.muted} />
                  <Text className="t-label text-accent">{index + 1}</Text>
                </View>
                <View className="flex-1">
                  {combine || block.kind === 'superset' ? (
                    <Text className="t-eyebrow text-accent">
                      {t(
                        combine
                          ? 'currentWorkout.combine'
                          : 'currentWorkout.superset.eyebrow',
                      )}
                    </Text>
                  ) : null}
                  <Text numberOfLines={2} className="t-label">
                    {name}
                  </Text>
                </View>
                {block.kind === 'superset' ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('currentWorkout.split')}
                    onPress={() => change({ kind: 'split', from: index })}
                    className="h-10 w-10 items-center justify-center rounded-full bg-surface-sunk"
                  >
                    <ClayIcon name="x" size={16} color={colors.muted} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })}
        {drop?.line != null ? (
          <View
            pointerEvents="none"
            className="absolute left-1 right-1 h-1 rounded-full bg-accent"
            style={{
              top: Math.max(
                0,
                Math.min(
                  blocks.length * ROW_HEIGHT - 4,
                  drop.line * ROW_HEIGHT - 2,
                ),
              ),
              zIndex: 3,
            }}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}
