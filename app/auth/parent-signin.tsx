import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useAuthStore, useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function ParentSignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuthenticated = useAuthStore(state => state.setAuthenticated);
  const setActiveProfile = useUserStore(state => state.setActiveProfile);
  const setCurrentHousehold = useUserStore(state => state.setCurrentHousehold);

  const handleSignIn = async () => {
    if (loading) return;
    
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        // Load parent's profile and household
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select(`
            *,
            households (*)
          `)
          .eq('auth_user_id', data.user.id)
          .eq('profile_type', 'parent')
          .single();

        if (profileError) throw profileError;

        // Store in app state
        setAuthenticated(true, data.user.id);
        setCurrentHousehold(profileData.households?.id);

        router.replace('/auth/profile-selector' as any);
      }
    } catch (error: any) {
      Alert.alert('Sign In Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 justify-center p-5 bg-gradient-to-br from-indigo-50 via-purple-50 to-blue-100"
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ThemedView style={styles.container} className="flex-1 justify-center">
          <ThemedView style={styles.form} className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
            <View style={styles.iconContainer} className="items-center mb-6">
              <View className="w-24 h-24 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full items-center justify-center shadow-lg">
                <ThemedText style={styles.icon} className="text-5xl">👨‍👩‍👧‍👦</ThemedText>
              </View>
            </View>
            
            <ThemedText style={styles.title} className="text-3xl font-bold text-center mb-2 text-gray-800">
              🔐 Parent Sign In
            </ThemedText>
            <ThemedText style={styles.subtitle} className="text-base text-center mb-8 text-gray-600 leading-6">
              Welcome back! Sign in to access your household management
            </ThemedText>

            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                📧 Email Address
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-indigo-400 focus:bg-white transition-colors"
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
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-indigo-400 focus:bg-white transition-colors"
                placeholder="Enter your password"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              className={`p-5 rounded-2xl mb-6 shadow-lg active:scale-95 transition-all ${
                loading 
                  ? 'bg-gray-400' 
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600'
              }`}
              onPress={handleSignIn}
              disabled={loading}
            >
              <ThemedText style={styles.buttonText} className="text-white text-center text-lg font-bold">
                {loading ? '🔄 Signing In...' : '🚪 Sign In'}
              </ThemedText>
            </TouchableOpacity>

            <View style={styles.linkContainer} className="items-center space-y-4">
              <TouchableOpacity
                style={styles.linkButton}
                className="items-center p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 shadow-sm active:scale-95 transition-transform w-full"
                onPress={() => router.push('/auth/parent-signup' as any)}
              >
                <ThemedText style={styles.linkText} className="text-green-700 text-base font-semibold text-center">
                  🏠 Need to create a household? Sign Up
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkButton}
                className="items-center p-3 rounded-xl bg-gray-50 border border-gray-200 shadow-sm active:scale-95 transition-transform"
                onPress={() => router.back()}
              >
                <ThemedText style={styles.linkText} className="text-gray-600 text-base font-medium">
                  ← Back to Profile Selector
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
