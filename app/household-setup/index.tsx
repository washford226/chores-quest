import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useCreateHousehold } from '../../lib/queries';

export default function HouseholdSetupScreen() {
  const [householdName, setHouseholdName] = useState('');
  const [displayName, setDisplayName] = useState('');
  
  const createHousehold = useCreateHousehold();

  const handleCreateHousehold = async () => {
    if (!householdName.trim() || !displayName.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      await createHousehold.mutateAsync({
        name: householdName.trim(),
        displayName: displayName.trim(),
      });
      
      Alert.alert(
        'Success!',
        `Household "${householdName}" created successfully!`,
        [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-100"
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ThemedView style={styles.form} className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
            <View style={styles.iconContainer} className="items-center mb-6">
              <View className="w-24 h-24 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-full items-center justify-center shadow-lg">
                <ThemedText style={styles.icon} className="text-5xl">
                  
                </ThemedText>
              </View>
            </View>
            
            <ThemedText style={styles.title} className="text-3xl font-bold text-center mb-2 text-gray-800">
              ✨ Create Your Household
            </ThemedText>
            <ThemedText style={styles.subtitle} className="text-base text-center mb-8 text-gray-600 leading-6">
              Start your family's quest journey together
            </ThemedText>

            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                👤 Your Display Name
              </ThemedText>
              <TextInput
                style={styles.input}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-teal-400 focus:bg-white transition-colors"
                placeholder="Enter your display name (e.g., Mom, Dad, Alex)"
                placeholderTextColor="#9CA3AF"
                value={displayName}
                onChangeText={setDisplayName}
                autoCapitalize="words"
              />
            </View>
            ) : (
              <View style={styles.inputContainer} className="mb-8">
                <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                  🏠 Household Name
                </ThemedText>
                <TextInput
                  style={styles.input}
                  className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-teal-400 focus:bg-white transition-colors"
                  placeholder="Enter household name (e.g., The Smith Family)"
                  placeholderTextColor="#9CA3AF"
                  value={householdName}
                  onChangeText={setHouseholdName}
                  autoCapitalize="words"
                />
                <ThemedText style={styles.helperText} className="text-sm text-gray-500 mt-3 text-center leading-5">
                  🌟 This will be your family's adventure headquarters!
                </ThemedText>
              </View>

            <TouchableOpacity
              style={[styles.button, createHousehold.isPending && styles.buttonDisabled]}
              className={`p-5 rounded-2xl mb-6 shadow-xl active:scale-95 transition-all ${
                createHousehold.isPending
                  ? 'bg-gray-400' 
                  : 'bg-gradient-to-r from-teal-500 to-cyan-600'
              }`}
              onPress={handleCreateHousehold}
              disabled={createHousehold.isPending}
            >
              <ThemedText style={styles.buttonText} className="text-white text-center text-lg font-bold">
                {createHousehold.isPending 
                  ? '⏳ Loading...' 
                  : '✨ Create Household'
                }
              </ThemedText>
            </TouchableOpacity>
          </ThemedView>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    justifyContent: 'center',
    minHeight: Platform.OS === 'ios' ? '90%' : '100%',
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
    backgroundColor: '#007AFF',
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
});
