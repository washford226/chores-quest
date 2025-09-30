import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function JoinHouseholdScreen() {
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const setCurrentHousehold = useUserStore(state => state.setCurrentHousehold);

  const handleJoinHousehold = async () => {
    if (loading) return;
    
    if (!inviteCode || inviteCode.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-character household code');
      return;
    }

    setLoading(true);

    try {
      // Look up household by invite code
      const { data: householdData, error: householdError } = await supabase
        .from('households')
        .select('*')
        .eq('invite_code', inviteCode.toUpperCase())
        .single();

      if (householdError || !householdData) {
        throw new Error('Invalid household code. Please check the code and try again.');
      }

      // Create device session for this household
      const { error: sessionError } = await supabase
        .from('device_sessions')
        .insert({
          household_id: householdData.id,
          device_name: 'Mobile Device', // TODO: Get actual device info
          platform: Platform.OS,
        });

      if (sessionError) {
        console.warn('Failed to create device session:', sessionError);
        // Continue anyway - not critical for functionality
      }

      Alert.alert(
        'Found Household!',
        `Ready to join "${householdData.name}"? You'll be able to select your profile on the next screen.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Join',
            onPress: () => {
              // Store household data in app state
              setCurrentHousehold(householdData.id);
              router.replace('/auth/profile-selector' as any);
            }
          }
        ]
      );
    } catch (error: any) {
      Alert.alert('Join Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatInviteCode = (text: string) => {
    // Auto-format to uppercase and limit to 6 characters
    return text.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 6);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 justify-center p-5 bg-gradient-to-br from-emerald-50 to-teal-100"
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ThemedView style={styles.container} className="flex-1 justify-center">
          <ThemedView style={styles.form} className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
            <View style={styles.iconContainer} className="items-center mb-6">
              <View className="w-24 h-24 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full items-center justify-center shadow-lg">
                <ThemedText style={styles.icon} className="text-5xl">🔗</ThemedText>
              </View>
            </View>
            
            <ThemedText style={styles.title} className="text-3xl font-bold text-center mb-2 text-gray-800">
              🏠 Join a Household
            </ThemedText>
            <ThemedText style={styles.subtitle} className="text-base text-center mb-8 text-gray-600 leading-6">
              Ask a parent for your household's 6-character code to get started
            </ThemedText>

            <View style={styles.codeInputContainer} className="mb-8 items-center">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-4">
                📝 Household Code
              </ThemedText>
              <View className="w-full relative">
                <TextInput
                  style={styles.codeInput}
                  className="border-3 border-emerald-400 bg-emerald-50 rounded-2xl p-6 text-3xl text-center font-bold tracking-widest w-full shadow-sm focus:border-emerald-500 focus:bg-white transition-colors"
                  placeholder="ABC123"
                  placeholderTextColor="#9CA3AF"
                  value={inviteCode}
                  onChangeText={(text) => setInviteCode(formatInviteCode(text))}
                  autoCapitalize="characters"
                  maxLength={6}
                />
                {inviteCode.length > 0 && (
                  <View className="absolute right-4 top-6">
                    <ThemedText className="text-emerald-600 text-xl">✓</ThemedText>
                  </View>
                )}
              </View>
              <ThemedText style={styles.helperText} className="text-sm text-gray-500 text-center mt-3 leading-5">
                💡 Enter the 6-character code from your parent's device
              </ThemedText>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              className={`p-5 rounded-2xl mb-6 shadow-lg active:scale-95 transition-all ${
                loading 
                  ? 'bg-gray-400' 
                  : 'bg-gradient-to-r from-emerald-500 to-teal-600'
              }`}
              onPress={handleJoinHousehold}
              disabled={loading}
            >
              <ThemedText style={styles.buttonText} className="text-white text-center text-lg font-bold">
                {loading ? '🔍 Looking Up Household...' : '🚀 Join Household'}
              </ThemedText>
            </TouchableOpacity>

            {/* Instructions */}
            <View style={styles.instructions} className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 mb-6">
              <View className="items-center mb-4">
                <ThemedText style={styles.instructionTitle} className="text-lg font-bold text-blue-800 text-center">
                  📚 How to find your code:
                </ThemedText>
              </View>
              <View className="space-y-3">
                <View className="flex-row items-start">
                  <View className="w-6 h-6 bg-blue-500 rounded-full items-center justify-center mr-3 mt-0.5">
                    <ThemedText className="text-white text-xs font-bold">1</ThemedText>
                  </View>
                  <ThemedText style={styles.instructionText} className="text-sm text-blue-700 flex-1 leading-5">
                    Ask a parent to open the app on their device
                  </ThemedText>
                </View>
                <View className="flex-row items-start">
                  <View className="w-6 h-6 bg-blue-500 rounded-full items-center justify-center mr-3 mt-0.5">
                    <ThemedText className="text-white text-xs font-bold">2</ThemedText>
                  </View>
                  <ThemedText style={styles.instructionText} className="text-sm text-blue-700 flex-1 leading-5">
                    They should go to Settings → "Add Device"
                  </ThemedText>
                </View>
                <View className="flex-row items-start">
                  <View className="w-6 h-6 bg-blue-500 rounded-full items-center justify-center mr-3 mt-0.5">
                    <ThemedText className="text-white text-xs font-bold">3</ThemedText>
                  </View>
                  <ThemedText style={styles.instructionText} className="text-sm text-blue-700 flex-1 leading-5">
                    They'll see a 6-character code to share with you
                  </ThemedText>
                </View>
              </View>
            </View>

            <View style={styles.linkContainer} className="items-center space-y-4">
              <TouchableOpacity
                style={styles.linkButton}
                className="items-center p-3 rounded-xl bg-gray-50 border border-gray-200 shadow-sm active:scale-95 transition-transform"
                onPress={() => router.back()}
              >
                <ThemedText style={styles.linkText} className="text-gray-600 text-base font-medium">
                  ← Back to Profile Selector
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkButton}
                className="items-center p-3 rounded-xl bg-blue-50 border border-blue-200 shadow-sm active:scale-95 transition-transform"
                onPress={() => router.push('/auth/parent-signin' as any)}
              >
                <ThemedText style={styles.linkText} className="text-blue-600 text-base font-medium">
                  👨‍👩‍👧‍👦 Parent? Sign In Here
                </ThemedText>
              </TouchableOpacity>
            </View>
          </ThemedView>
        </ThemedView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  form: {
    backgroundColor: 'white',
    padding: 30,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    opacity: 0.7,
    color: '#666',
  },
  codeInputContainer: {
    marginBottom: 30,
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  codeInput: {
    borderWidth: 2,
    borderColor: '#34C759',
    padding: 20,
    borderRadius: 12,
    fontSize: 24,
    backgroundColor: '#f8fffe',
    width: '100%',
    textAlign: 'center',
    letterSpacing: 4,
    fontWeight: '600',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  button: {
    backgroundColor: '#34C759',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  instructions: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
    paddingLeft: 8,
  },
  linkContainer: {
    alignItems: 'center',
  },
  linkButton: {
    alignItems: 'center',
    padding: 10,
  },
  linkText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
