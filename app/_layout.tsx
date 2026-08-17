import '../global.css';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { StatusBar } from 'expo-status-bar';

import { useAppStore } from '../store/useAppStore';

export default function RootLayout() {
  const init = useAppStore((s) => s.init);
  const themePref = useAppStore((s) => s.profile.theme);
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    setColorScheme(themePref);
  }, [themePref, setColorScheme]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="route/[id]" />
          <Stack.Screen name="organize/[id]" />
          <Stack.Screen name="deliver/[id]" options={{ gestureEnabled: false }} />
          <Stack.Screen name="summary/[id]" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
