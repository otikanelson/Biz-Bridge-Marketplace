import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold, useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { router, SplashScreen, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppGate } from '@/components/layout/AppGate';
import { PushListener } from '@/components/layout/PushListener';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { persistOptions, queryClient, startQueryListeners } from '@/lib/queryClient';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync();

// Opening a link straight to a service still gives you Home to go back to.
export const unstable_settings = { initialRouteName: '(tabs)' };

function Navigation() {
  const { colors } = useTheme();
  const { loading } = useAuth();
  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);
  return (
    <>
      <StatusBar style="light" />
      <AppGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="report" options={{ presentation: 'modal' }} />
        </Stack>
      </AppGate>
      <PushListener />
    </>
  );
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  useEffect(startQueryListeners, []);
  if (!loaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <Navigation />
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}

/** Shown instead of closing the app when a screen crashes. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const [details, setDetails] = useState(false);
  useEffect(() => { SplashScreen.hideAsync(); }, []);
  return (
    <ThemeProvider>
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#fff' }}>
        <Text size={20} weight="600" style={{ color: '#111827' }}>Something went wrong</Text>
        <Text style={{ color: '#4b5563' }}>The screen ran into a problem. Your account and orders are safe.</Text>
        <Button title="Try again" variant="primary" onPress={retry} />
        <Button title="Go to the home page" onPress={() => { router.replace('/'); retry(); }} />
        <Button title={details ? error.message : 'Show details'} variant="link" onPress={() => setDetails(true)} />
      </View>
    </ThemeProvider>
  );
}
