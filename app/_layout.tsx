import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { useAuthStore, useUserStore } from '../lib/store';
import { supabase } from '../lib/supabase';

import { AchievementNotificationProvider } from '@/components/achievements/AchievementNotificationProvider';
import { AnimationOrchestratorProvider } from '@/contexts/AnimationOrchestratorContext';
import { AvatarUnlockProvider } from '@/contexts/AvatarUnlockContext';
import { FontProvider } from '@/contexts/FontContext';
import { PrizeBannerProvider } from '@/contexts/PrizeBannerContext';
import { ThemeProvider as ChoresQuestThemeProvider } from '@/contexts/ThemeContext';
import { ThemeUnlockProvider } from '@/contexts/ThemeUnlockContext';
import { XPBannerProvider } from '@/contexts/XPBannerContext';
import { useAppStateRefresh } from '@/hooks/useAppStateRefresh';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    // Space Mono (existing)
    'SpaceMono': require('../assets/fonts/SpaceMono-Regular.ttf'),
    
    // Roboto family
    'Roboto-Regular': require('../assets/fonts/Roboto-Regular.ttf'),
    'Roboto-Medium': require('../assets/fonts/Roboto-Medium.ttf'),
    'Roboto-SemiBold': require('../assets/fonts/Roboto-SemiBold.ttf'),
    'Roboto-Bold': require('../assets/fonts/Roboto-Bold.ttf'),
    
    // Open Sans family
    'OpenSans-Regular': require('../assets/fonts/OpenSans-Regular.ttf'),
    'OpenSans-Medium': require('../assets/fonts/OpenSans-Medium.ttf'),
    'OpenSans-SemiBold': require('../assets/fonts/OpenSans-SemiBold.ttf'),
    'OpenSans-Bold': require('../assets/fonts/OpenSans-Bold.ttf'),
    
    // Lato family
    'Lato-Regular': require('../assets/fonts/Lato-Regular.ttf'),
    'Lato-Bold': require('../assets/fonts/Lato-Bold.ttf'),
    
    // Nunito family
    'Nunito-Regular': require('../assets/fonts/Nunito-Regular.ttf'),
    'Nunito-Medium': require('../assets/fonts/Nunito-Medium.ttf'),
    'Nunito-SemiBold': require('../assets/fonts/Nunito-SemiBold.ttf'),
    'Nunito-Bold': require('../assets/fonts/Nunito-Bold.ttf'),
    
    // Dancing Script family (elegant script font)
    'DancingScript-Regular': require('../assets/fonts/DancingScript-Regular.ttf'),
    'DancingScript-Medium': require('../assets/fonts/DancingScript-Medium.ttf'),
    'DancingScript-SemiBold': require('../assets/fonts/DancingScript-SemiBold.ttf'),
    'DancingScript-Bold': require('../assets/fonts/DancingScript-Bold.ttf'),
    
    // Specialty fonts
    'MedievalSharp-Regular': require('../assets/fonts/MedievalSharp-Regular.ttf'),
    'Metamorphous-Regular': require('../assets/fonts/Metamorphous-Regular.ttf'),
    'Righteous-Regular': require('../assets/fonts/Righteous-Regular.ttf'),
  });
  
  // React Query client
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 2, // 2 minutes default
        retry: 2,
        refetchOnWindowFocus: true, // Refresh when app comes to foreground
        refetchOnMount: 'always', // Always check for updates on mount
      },
    },
  }));

  // Auth initialization
  const { setAuthenticated } = useAuthStore();
  const { clearUserData } = useUserStore();

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthenticated(!!session, session?.user?.id);
      // Clear user data if no session
      if (!session) {
        clearUserData();
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(!!session, session?.user?.id);
      // Clear user data when signing out
      if (!session) {
        clearUserData();
      }
    });

    return () => subscription.unsubscribe();
  }, [setAuthenticated, clearUserData]);

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  // Component to handle app state refresh inside QueryClientProvider
  const AppStateHandler = () => {
    useAppStateRefresh();
    return null;
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AppStateHandler />
      <ChoresQuestThemeProvider>
        <FontProvider>
          <AvatarUnlockProvider>
            <ThemeUnlockProvider>
              <XPBannerProvider>
                <PrizeBannerProvider>
                  <AchievementNotificationProvider>
                    <AnimationOrchestratorProvider>
                    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
                      <Stack initialRouteName="index">
                      <Stack.Screen name="index" options={{ headerShown: false }} />
                      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                      <Stack.Screen name="(screens)" options={{ headerShown: false }} />
                      <Stack.Screen name="(quests)/create" options={{ headerShown: false }} />
                      <Stack.Screen name="(rewards)/manage-prizes" options={{ headerShown: false }} />
                      <Stack.Screen name="(rewards)/prizes-overview" options={{ headerShown: false }} />
                      <Stack.Screen name="auth" options={{ headerShown: false }} />
                      <Stack.Screen name="household-setup/index" options={{ headerShown: false, title: "Household Setup" }} />
                      <Stack.Screen name="+not-found" />
                    </Stack>
                      <StatusBar style="auto" />
                    </ThemeProvider>
                    </AnimationOrchestratorProvider>
                  </AchievementNotificationProvider>
                </PrizeBannerProvider>
              </XPBannerProvider>
            </ThemeUnlockProvider>
          </AvatarUnlockProvider>
        </FontProvider>
      </ChoresQuestThemeProvider>
    </QueryClientProvider>
  );
}
