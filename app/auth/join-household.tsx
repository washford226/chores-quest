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
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ThemedView style={styles.container}>
          <ThemedView style={styles.form}>
            <View style={styles.iconContainer}>
              <ThemedText style={styles.icon}>🔗</ThemedText>
            </View>
            
            <ThemedText style={styles.title}>
              Join a Household
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              Ask a parent for your household's 6-character code
            </ThemedText>

            <View style={styles.codeInputContainer}>
              <ThemedText style={styles.inputLabel}>Household Code</ThemedText>
              <TextInput
                style={styles.codeInput}
                placeholder="ABC123"
                placeholderTextColor="#999"
                value={inviteCode}
                onChangeText={(text) => setInviteCode(formatInviteCode(text))}
                autoCapitalize="characters"
                maxLength={6}
              />
              <ThemedText style={styles.helperText}>
                Enter the 6-character code from your parent's device
              </ThemedText>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleJoinHousehold}
              disabled={loading}
            >
              <ThemedText style={styles.buttonText}>
                {loading ? 'Looking Up Household...' : 'Join Household'}
              </ThemedText>
            </TouchableOpacity>

            {/* Instructions */}
            <View style={styles.instructions}>
              <ThemedText style={styles.instructionTitle}>How to find your code:</ThemedText>
              <ThemedText style={styles.instructionText}>
                1. Ask a parent to open the app on their device
              </ThemedText>
              <ThemedText style={styles.instructionText}>
                2. They should go to Settings → "Add Device"
              </ThemedText>
              <ThemedText style={styles.instructionText}>
                3. They'll see a 6-character code to share with you
              </ThemedText>
            </View>

            <View style={styles.linkContainer}>
              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => router.back()}
              >
                <ThemedText style={styles.linkText}>
                  ← Back to Profile Selector
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => router.push('/auth/parent-signin' as any)}
              >
                <ThemedText style={styles.linkText}>
                  Parent? Sign In Here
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
