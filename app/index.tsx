import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { ThemedText } from '../components/ThemedText';
import { ThemedView } from '../components/ThemedView';
import { useAuthStore, useUserStore } from '../lib/store';

export default function Index() {
  const [isReady, setIsReady] = useState(false);
  const [hasNavigated, setHasNavigated] = useState(false);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const activeProfile = useUserStore(state => state.activeProfile);
  const clearUserData = useUserStore(state => state.clearUserData);

  useEffect(() => {
    // Wait for both stores to potentially rehydrate from AsyncStorage
    const timer = setTimeout(() => {
      setIsReady(true);
    }, 500); // Increased delay to ensure proper hydration

    // Fallback timeout - if we haven't navigated after 2 seconds, force navigation to auth
    const fallbackTimer = setTimeout(() => {
      if (!hasNavigated) {
        console.log('Fallback navigation triggered');
        setHasNavigated(true);
        router.replace('auth' as any);
      }
    }, 2000);

    return () => {
      clearTimeout(timer);
      clearTimeout(fallbackTimer);
    };
  }, [hasNavigated]);

  useEffect(() => {
    if (!isReady || hasNavigated) return;

    console.log('Navigation check:', { isAuthenticated, activeProfile: !!activeProfile });
    
    // Handle inconsistent state: activeProfile exists but not authenticated
    if (!isAuthenticated && activeProfile) {
      console.log('Inconsistent state detected: clearing user data');
      clearUserData();
      // Don't navigate yet, let the next render cycle handle it
      return;
    }
    
    setHasNavigated(true);

    if (!isAuthenticated) {
      // Not authenticated - go to auth welcome screen
      console.log('Navigating to auth screen');
      router.replace('auth' as any);
    } else if (activeProfile) {
      // Authenticated with active profile - go to main app
      router.replace('/(tabs)');
    } else {
      // Authenticated but no profile - go to profile selector
      console.log('Navigating to profile selector');
      router.replace('auth/profile-selector' as any);
    }
  }, [isAuthenticated, activeProfile, isReady, hasNavigated, clearUserData]);

  // Show loading while determining navigation
  return (
    <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" />
      <ThemedText style={{ marginTop: 16, opacity: 0.6 }}>
        Loading Chores Quest...
      </ThemedText>
    </ThemedView>
  );
}
