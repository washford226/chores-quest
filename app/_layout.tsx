import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import { useAuthStore } from '../lib/store';
import { supabase } from '../lib/supabase';

import { useColorScheme } from '@/hooks/useColorScheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });
  
  // React Query client
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5 minutes
        retry: 2,
      },
    },
  }));

  // Auth initialization
  const { setAuthenticated } = useAuthStore();

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthenticated(!!session, session?.user?.id);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(!!session, session?.user?.id);
    });

    return () => subscription.unsubscribe();
  }, [setAuthenticated]);

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="auth/index" options={{ headerShown: false, title: "Auth" }} />
          <Stack.Screen name="auth/profile-selector" options={{ headerShown: false, title: "Select Profile" }} />
          <Stack.Screen name="auth/parent-signin" options={{ headerShown: false, title: "Parent Sign In" }} />
          <Stack.Screen name="auth/parent-signup" options={{ headerShown: false, title: "Parent Sign Up" }} />
          <Stack.Screen name="auth/join-household" options={{ headerShown: false, title: "Join Household" }} />
          <Stack.Screen name="auth/add-edit-kid-profile" options={{ headerShown: false, title: "Add Kid Profile" }} />
          <Stack.Screen name="auth/household-settings" options={{ headerShown: false, title: "Household Settings" }} />
          <Stack.Screen name="household-setup/index" options={{ headerShown: false, title: "Household Setup" }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
