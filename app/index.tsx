import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { ThemedText } from '../components/ThemedText';
import { ThemedView } from '../components/ThemedView';
import { useCurrentProfile, useHasHydrated } from '../store/appState';

export default function Index() {
  const hasHydrated = useHasHydrated();
  const currentProfile = useCurrentProfile();

  useEffect(() => {
    if (!hasHydrated) return;

    if (currentProfile) {
      router.replace('/(tabs)');
    } else {
      router.replace('/auth/profile-selector' as any);
    }
  }, [hasHydrated, currentProfile]);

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
