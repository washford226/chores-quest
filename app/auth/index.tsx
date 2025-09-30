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
    <ThemedView style={styles.container} className="flex-1 bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-800">
      <View style={styles.content} className="flex-1 justify-center px-8 max-w-md self-center">
        <View className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 shadow-2xl border border-white/20">
          <ThemedText style={styles.title} className="text-5xl font-bold text-center mb-3 text-white">
            🏠 Chores Quest
          </ThemedText>
          <ThemedText style={styles.subtitle} className="text-xl text-center mb-6 text-white/90 font-semibold leading-7">
            Turn household chores into an adventure!
          </ThemedText>
          
          <ThemedText style={styles.description} className="text-base text-center mb-8 leading-6 text-white/80">
            Create households, assign chores, earn XP, and unlock rewards. 
            Make family responsibilities fun with our RPG-style chore management system.
          </ThemedText>

          <View style={styles.features} className="mb-8">
            <View className="bg-white/5 rounded-2xl p-6 border border-white/10">
              <ThemedText style={styles.feature} className="text-base mb-3 text-white/90 font-medium flex-row items-center">
                ✨ RPG-style progression system
              </ThemedText>
              <ThemedText style={styles.feature} className="text-base mb-3 text-white/90 font-medium flex-row items-center">
                👨‍👩‍👧‍👦 Family household management
              </ThemedText>
              <ThemedText style={styles.feature} className="text-base mb-3 text-white/90 font-medium flex-row items-center">
                🏆 Rewards and unlockables
              </ThemedText>
              <ThemedText style={styles.feature} className="text-base text-white/90 font-medium flex-row items-center">
                📊 Progress tracking and statistics
              </ThemedText>
            </View>
          </View>

          <View style={styles.buttonContainer} className="space-y-4">
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              className="py-4 px-6 rounded-2xl items-center bg-gradient-to-r from-green-500 to-emerald-600 shadow-2xl active:scale-95 transition-transform"
              onPress={() => router.push('/auth/parent-signup' as any)}
            >
              <ThemedText style={[styles.buttonText, styles.primaryButtonText]} className="text-white text-xl font-bold">
                🚀 Sign Up
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              className="py-4 px-6 rounded-2xl items-center bg-white/20 border-2 border-white/40 backdrop-blur-sm shadow-xl active:scale-95 transition-transform"
              onPress={() => router.push('/auth/parent-signin' as any)}
            >
              <ThemedText style={[styles.buttonText, styles.secondaryButtonText]} className="text-white text-xl font-bold">
                🔑 Log In
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.tertiaryButton]}
              className="py-4 px-6 rounded-2xl items-center bg-white/10 border border-white/30 backdrop-blur-sm shadow-lg active:scale-95 transition-transform"
              onPress={() => router.push('/auth/join-household' as any)}
            >
              <ThemedText style={[styles.buttonText, styles.tertiaryButtonText]} className="text-white/90 text-lg font-semibold">
                🏠 Join Household
              </ThemedText>
            </TouchableOpacity>
          </View>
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
