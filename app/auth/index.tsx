import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useAuthStore, useUserStore } from '../../lib/store';

export default function WelcomeScreen() {
  const { isAuthenticated } = useAuthStore();
  const { activeProfile } = useUserStore();

  useEffect(() => {
    // If already authenticated and has a profile, redirect to main app
    if (isAuthenticated && activeProfile) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, activeProfile]);

  return (
    <ThemedView style={styles.container}>
      <View style={styles.content}>
        <ThemedText style={styles.title}>🏠 Chores Quest</ThemedText>
        <ThemedText style={styles.subtitle}>
          Turn household chores into an adventure!
        </ThemedText>
        
        <ThemedText style={styles.description}>
          Create households, assign chores, earn XP, and unlock rewards. 
          Make family responsibilities fun with our RPG-style chore management system.
        </ThemedText>

        <View style={styles.features}>
          <ThemedText style={styles.feature}>✨ RPG-style progression system</ThemedText>
          <ThemedText style={styles.feature}>👨‍👩‍👧‍👦 Family household management</ThemedText>
          <ThemedText style={styles.feature}>📸 Photo verification for chores</ThemedText>
          <ThemedText style={styles.feature}>🏆 Rewards and unlockables</ThemedText>
          <ThemedText style={styles.feature}>📊 Progress tracking and statistics</ThemedText>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={() => router.push('/auth/parent-signup' as any)}
          >
            <ThemedText style={[styles.buttonText, styles.primaryButtonText]}>
              Sign Up
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={() => router.push('/auth/parent-signin' as any)}
          >
            <ThemedText style={[styles.buttonText, styles.secondaryButtonText]}>
              Log In
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.tertiaryButton]}
            onPress={() => router.push('/auth/join-household' as any)}
          >
            <ThemedText style={[styles.buttonText, styles.tertiaryButtonText]}>
              Join Household
            </ThemedText>
          </TouchableOpacity>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 30,
    maxWidth: 400,
    alignSelf: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#1a1a1a',
  },
  subtitle: {
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
    fontWeight: '600',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
    color: '#555',
  },
  features: {
    marginBottom: 40,
  },
  feature: {
    fontSize: 16,
    marginBottom: 8,
    paddingLeft: 10,
    color: '#333',
  },
  buttonContainer: {
    gap: 15,
  },
  button: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  tertiaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#999',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: 'white',
  },
  secondaryButtonText: {
    color: '#007AFF',
  },
  tertiaryButtonText: {
    color: '#666',
  },
});
