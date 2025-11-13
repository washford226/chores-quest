import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { initializeUserLevelRewards } from '../../lib/services/levelRewardService';
import { useAuthStore, useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function ParentSignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [parentName, setParentName] = useState('');
  const [householdName, setHouseholdName] = useState('');
  const [parentPin, setParentPin] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuthenticated = useAuthStore(state => state.setAuthenticated);
  const setActiveProfile = useUserStore(state => state.setActiveProfile);
  const setCurrentHousehold = useUserStore(state => state.setCurrentHousehold);

  const handleSignUp = async () => {
    if (loading) return;
    
    if (!email || !password || !confirmPassword || !parentName || !householdName || !parentPin) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    if (parentPin.length !== 4 || !/^\d+$/.test(parentPin)) {
      Alert.alert('Error', 'Parent PIN must be exactly 4 digits');
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create parent auth account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) {
        console.error('Auth signup error:', authError);
        throw authError;
      }

      if (authData.user) {
        console.log('Auth user created:', authData.user.id);
        
        // Step 2: Create household with proper invite code
        let householdData;
        const { data: rpcData, error: householdError } = await supabase
          .rpc('create_household_with_invite', {
            household_name: householdName,
            creator_auth_id: authData.user.id
          });

        if (householdError || !rpcData) {
          console.log('RPC failed, using fallback:', householdError?.message);
          
          // Fallback if RPC doesn't exist - create manually
          const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
          const { data: fallbackHouseholdData, error: fallbackError } = await supabase
            .from('households')
            .insert({
              name: householdName,
              created_by: authData.user.id,
              invite_code: inviteCode,
            })
            .select()
            .single();
          
          if (fallbackError) {
            console.error('Household creation error:', fallbackError);
            throw fallbackError;
          }
          householdData = fallbackHouseholdData;
        } else {
          // Get the created household data
          const { data: createdHousehold, error: fetchError } = await supabase
            .from('households')
            .select()
            .eq('id', rpcData)
            .single();
          
          if (fetchError) {
            console.error('Household fetch error:', fetchError);
            throw fetchError;
          }
          householdData = createdHousehold;
        }

        console.log('Household created:', householdData);

        // Step 3: Create parent profile
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .insert({
            household_id: householdData.id,
            auth_user_id: authData.user.id,
            display_name: parentName,
            avatar_id: '👨',
            profile_type: 'parent',
            role: 'admin',
            pin_hash: `simple:${parentPin}`, // TODO: Use proper hashing in production
            total_xp: 0,
          })
          .select()
          .single();

        if (profileError) {
          console.error('Profile creation error:', profileError);
          throw profileError;
        }
        
        console.log('Profile created:', profileData);

        // Initialize level rewards for new parent profile
        try {
          await initializeUserLevelRewards(profileData.id);
        } catch (rewardError) {
          console.error('Failed to initialize level rewards for parent:', rewardError);
          // Don't fail the signup process for this
        }

        // Store in app state
        setCurrentHousehold(householdData.id);
        setActiveProfile(profileData);
        setAuthenticated(true, authData.user.id);

        Alert.alert(
          'Success!', 
          `Household "${householdName}" created! Your invite code is: ${householdData.invite_code}. Check your email to verify your account.`,
          [{ 
            text: 'OK', 
            onPress: () => router.replace('/auth/profile-selector' as any) 
          }]
        );
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      Alert.alert(
        'Signup Failed', 
        `Database error saving new user: ${error.message || error.toString()}\n\nPlease check the console for more details.`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-100"
    >
      <ThemedView style={styles.container} className="flex-1">
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          className="absolute top-12 left-5 z-10 p-3 rounded-2xl bg-white shadow-lg border border-gray-200"
          onPress={() => router.back()}
        >
          <ThemedText style={styles.backButtonText} className="text-lg font-semibold text-orange-600">
            ← Back
          </ThemedText>
        </TouchableOpacity>

        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <ThemedView style={styles.form} className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
              <View style={styles.iconContainer} className="items-center mb-6">
                <View className="w-24 h-24 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full items-center justify-center shadow-lg">
                  <ThemedText style={styles.icon} className="text-5xl">🏰</ThemedText>
                </View>
              </View>
              
              <ThemedText style={styles.title} className="text-3xl font-bold text-center mb-2 text-gray-800">
                🌟 Create Your Household
              </ThemedText>
              <ThemedText style={styles.subtitle} className="text-base text-center mb-8 text-gray-600 leading-6">
                Start your family's adventure together and build lasting memories
              </ThemedText>

            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                👤 Your Name
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-orange-400 focus:bg-white transition-colors"
                placeholder="Enter your name (e.g., Mom, Dad)"
                placeholderTextColor="#9CA3AF"
                value={parentName}
                onChangeText={setParentName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                🏠 Household Name
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-orange-400 focus:bg-white transition-colors"
                placeholder="Enter household name (e.g., The Smith Family)"
                placeholderTextColor="#9CA3AF"
                value={householdName}
                onChangeText={setHouseholdName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                📧 Email Address
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-orange-400 focus:bg-white transition-colors"
                placeholder="Enter your email address"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>

            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                🔒 Password
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-orange-400 focus:bg-white transition-colors"
                placeholder="Enter your password (min 6 characters)"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password-new"
              />
            </View>

            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                🔐 Confirm Password
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-orange-400 focus:bg-white transition-colors"
                placeholder="Re-enter your password"
                placeholderTextColor="#9CA3AF"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoComplete="password-new"
              />
            </View>

            <View style={styles.inputContainer} className="mb-8">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                🔑 Parent PIN (4 digits)
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-xl text-center font-mono focus:border-orange-400 focus:bg-white transition-colors tracking-widest"
                placeholder="••••"
                placeholderTextColor="#9CA3AF"
                value={parentPin}
                onChangeText={setParentPin}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
              />
              <ThemedText style={styles.helperText} className="text-sm text-gray-500 mt-3 text-center leading-5">
                💡 You'll use this PIN to access parent features on any device
              </ThemedText>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              className={`p-5 rounded-2xl mb-6 shadow-xl active:scale-95 transition-all ${
                loading 
                  ? 'bg-gray-400' 
                  : 'bg-gradient-to-r from-orange-500 to-amber-600'
              }`}
              onPress={handleSignUp}
              disabled={loading}
            >
              <ThemedText style={styles.buttonText} className="text-white text-center text-lg font-bold">
                {loading ? '🏗️ Creating Household...' : '🚀 Create Household'}
              </ThemedText>
            </TouchableOpacity>

            <View style={styles.linkContainer} className="items-center">
              <TouchableOpacity
                style={styles.linkButton}
                className="items-center p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 shadow-sm active:scale-95 transition-transform w-full"
                onPress={() => router.push('/auth/parent-signin' as any)}
              >
                <ThemedText style={styles.linkText} className="text-blue-700 text-base font-semibold text-center">
                  🔑 Already have a household? Sign In
                </ThemedText>
              </TouchableOpacity>
            </View>
            </ThemedView>
          </ScrollView>
        </TouchableWithoutFeedback>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    zIndex: 1,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: Platform.OS === 'ios' ? 100 : 80,
    paddingHorizontal: 20,
    paddingBottom: 40,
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
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    fontStyle: 'italic',
  },
  button: {
    backgroundColor: '#34C759',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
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
