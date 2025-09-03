import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { ThemedText } from '../components/ThemedText';
import { ThemedView } from '../components/ThemedView';
import { useAuthStore, useUserStore } from '../lib/store';

export default function Index() {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const activeProfile = useUserStore(state => state.activeProfile);

  useEffect(() => {
    // Add a small delay to ensure stores have hydrated
    const timer = setTimeout(() => {
      if (activeProfile) {
        router.replace('/(tabs)');
      } else {
        router.replace('/auth/profile-selector' as any);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [activeProfile]);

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
