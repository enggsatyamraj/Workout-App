import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { queryClient } from '@/lib/query-client';
import { SessionProvider, useSession } from '@/lib/session';
import { AppThemeProvider, useTheme } from '@/theme/theme-provider';
import { ActiveWorkoutProvider } from '@/workout/active-workout';
import { RoutineDraftProvider } from '@/workout/routine-draft';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <Navigation />
        </SessionProvider>
      </QueryClientProvider>
    </AppThemeProvider>
  );
}

function Navigation() {
  const { status, user } = useSession();
  const { colors, scheme } = useTheme();

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hide();
  }, [status]);

  if (status === 'loading') return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.textPrimary,
      border: colors.divider,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="auto" />
      {/* Keyed by user, so one account never sees another's unfinished workout */}
      <ActiveWorkoutProvider key={user?.id ?? 'signed-out'} ownerId={user?.id ?? ''}>
        <RoutineDraftProvider>
          <Stack screenOptions={{ headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
            <Stack.Protected guard={status === 'signedIn'}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="workout" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="routine" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
              <Stack.Screen
                name="pick-exercises"
                options={{
                  presentation: 'formSheet',
                  headerShown: false,
                  sheetGrabberVisible: true,
                  sheetAllowedDetents: [0.92],
                  sheetCornerRadius: 28,
                }}
              />
              <Stack.Screen name="exercise-info/[id]" options={{ presentation: 'modal', title: '', headerTitleAlign: 'center', headerTransparent: false }} />
            </Stack.Protected>
            <Stack.Protected guard={status === 'signedOut'}>
              <Stack.Screen name="sign-in" options={{ headerShown: false }} />
              <Stack.Screen name="register" options={{ title: '' }} />
            </Stack.Protected>
          </Stack>
        </RoutineDraftProvider>
      </ActiveWorkoutProvider>
    </ThemeProvider>
  );
}
