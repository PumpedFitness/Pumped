import './global.css';
// Initialize i18next before the first render (side-effect import).
import { i18n } from '@/i18n';

import { useCallback, useEffect, useState } from 'react';
import { HeroUINativeProvider } from 'heroui-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { Alert, AppState, StatusBar, Text, View } from 'react-native';
import { Uniwind } from 'uniwind';
import { AppNavigator } from '@/navigation/AppNavigator';
import { LaunchScreen } from '@/components/brand/LaunchScreen';
import { UndoToastProvider } from '@/components/feedback/UndoToast';
import { connectWorkoutRecovery } from '@/application/workouts/workoutRecovery';
import { initDatabase } from '@/data/local/database';
import { validateHealthSources } from '@/data/local/health/source';
import { useAuthStore } from '@/stores/authStore';
import { useHomescreenStore } from '@/stores/homescreenStore';

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [launchFinished, setLaunchFinished] = useState(false);
  const finishLaunch = useCallback(() => setLaunchFinished(true), []);
  const authReady = useAuthStore(s => s.isReady);
  const userId = useAuthStore(s => s.userId);
  const initializeAuth = useAuthStore(s => s.initialize);
  const initializeHomescreen = useHomescreenStore(s => s.initialize);

  useEffect(() => {
    Uniwind.setTheme('light');
  }, []);

  // Auth initializes from MMKV (no DB needed), so it can run first
  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Homescreen layout initializes from MMKV once per launch (not per
  // HomeScreen mount, which would reset user widget customization).
  useEffect(() => {
    initializeHomescreen();
  }, [initializeHomescreen]);

  // Initialize the database once the local user identity is available.
  useEffect(() => {
    let cancelled = false;
    let disconnect: (() => void) | undefined;
    if (authReady && userId) {
      initDatabase()
        .then(() => {
          // Meldet ein fehlendes OAuth-Rücksprung-Schema jetzt, statt es beim
          // Consent als Netzwerkfehler auftauchen zu lassen.
          if (cancelled) return;
          validateHealthSources();
          const recovery = connectWorkoutRecovery(problem =>
            Alert.alert(
              problem === 'read'
                ? i18n.t('common.draftReadError')
                : i18n.t('common.draftWriteError'),
            ),
          );
          const subscription = AppState.addEventListener('change', state => {
            if (state !== 'active') recovery.flush();
          });
          disconnect = () => {
            subscription.remove();
            recovery.disconnect();
          };
          setDbReady(true);
        })
        .catch(error => {
          console.error('Failed to initialize database:', error);
          setDbError(
            error instanceof Error
              ? error.message
              : i18n.t('common.unknownDatabaseError'),
          );
        });
    }
    return () => {
      cancelled = true;
      disconnect?.();
    };
  }, [authReady, userId]);

  if (dbError) {
    return (
      <View className="flex-1 items-center justify-center bg-[#EAE3D5] px-8">
        <Text className="text-center text-lg font-bold text-[#34362C]">
          {i18n.t('common.databaseError')}
        </Text>
        <Text className="mt-3 text-center text-[#34362C]">{dbError}</Text>
      </View>
    );
  }

  const appReady = dbReady && authReady;

  // The app mounts behind the launch screen as soon as it is ready, so the
  // first render has settled by the time the launch animation lifts away.
  return (
    <View className="flex-1 bg-[#EAE3D5]">
      {appReady ? (
        <GestureHandlerRootView style={{ flex: 1 }} className="flex-1">
          <SafeAreaProvider initialMetrics={initialWindowMetrics}>
            <HeroUINativeProvider>
              <UndoToastProvider>
                <StatusBar barStyle="dark-content" />
                <AppNavigator />
              </UndoToastProvider>
            </HeroUINativeProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      ) : null}
      {launchFinished ? null : (
        <LaunchScreen ready={appReady} onFinished={finishLaunch} />
      )}
    </View>
  );
}
