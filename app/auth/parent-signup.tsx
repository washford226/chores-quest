import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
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
            avatar_emoji: '👨',
            profile_type: 'parent',
            role: 'admin',
            pin_hash: `simple:${parentPin}`, // TODO: Use proper hashing in production
            total_xp: 0,
            current_level: 1,
          })
          .select()
          .single();

        if (profileError) {
          console.error('Profile creation error:', profileError);
          throw profileError;
        }
        
        console.log('Profile created:', profileData);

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
    >
      <ThemedView style={styles.container}>
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ThemedText style={styles.backButtonText}>← Back</ThemedText>
        </TouchableOpacity>

        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <ThemedView style={styles.form}>
              <View style={styles.iconContainer}>
                <ThemedText style={styles.icon}>🏰</ThemedText>
              </View>
              
              <ThemedText style={styles.title}>
                Create Your Household
              </ThemedText>
              <ThemedText style={styles.subtitle}>
                Start your family's adventure together
              </ThemedText>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Your Name</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter your name (e.g., Mom, Dad)"
                placeholderTextColor="#999"
                value={parentName}
                onChangeText={setParentName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Household Name</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter household name (e.g., The Smith Family)"
                placeholderTextColor="#999"
                value={householdName}
                onChangeText={setHouseholdName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Email Address</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter your email address"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Password</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter your password (min 6 characters)"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password-new"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Confirm Password</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Re-enter your password"
                placeholderTextColor="#999"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoComplete="password-new"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Parent PIN (4 digits)</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Create a 4-digit PIN for parent mode"
                placeholderTextColor="#999"
                value={parentPin}
                onChangeText={setParentPin}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
              />
              <ThemedText style={styles.helperText}>
                You'll use this PIN to access parent features on any device
              </ThemedText>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSignUp}
              disabled={loading}
            >
              <ThemedText style={styles.buttonText}>
                {loading ? 'Creating Household...' : 'Create Household'}
              </ThemedText>
            </TouchableOpacity>

            <View style={styles.linkContainer}>
              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => router.push('/auth/parent-signin' as any)}
              >
                <ThemedText style={styles.linkText}>
                  Already have a household? Sign In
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
