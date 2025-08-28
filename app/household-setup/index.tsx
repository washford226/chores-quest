import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useCreateHousehold, useJoinHousehold } from '../../lib/queries';

export default function HouseholdSetupScreen() {
  const [householdName, setHouseholdName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  
  const createHousehold = useCreateHousehold();
  const joinHousehold = useJoinHousehold();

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

  const handleJoinHousehold = async () => {
    if (!inviteCode.trim() || !displayName.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      await joinHousehold.mutateAsync({
        inviteCode: inviteCode.trim(),
        displayName: displayName.trim(),
      });
      
      Alert.alert(
        'Success!',
        'Joined household successfully!',
        [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.form}>
        <ThemedText style={styles.title}>
          {isJoining ? 'Join a Household' : 'Create Your Household'}
        </ThemedText>

        <TextInput
          style={styles.input}
          placeholder="Your display name"
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
        />

        {isJoining ? (
          <TextInput
            style={styles.input}
            placeholder="Invite Code (e.g. ABC123)"
            value={inviteCode}
            onChangeText={setInviteCode}
            autoCapitalize="characters"
          />
        ) : (
          <TextInput
            style={styles.input}
            placeholder="Household name"
            value={householdName}
            onChangeText={setHouseholdName}
            autoCapitalize="words"
          />
        )}

        <TouchableOpacity
          style={[styles.button, (createHousehold.isPending || joinHousehold.isPending) && styles.buttonDisabled]}
          onPress={isJoining ? handleJoinHousehold : handleCreateHousehold}
          disabled={createHousehold.isPending || joinHousehold.isPending}
        >
          <Text style={styles.buttonText}>
            {createHousehold.isPending || joinHousehold.isPending 
              ? 'Loading...' 
              : isJoining ? 'Join Household' : 'Create Household'
            }
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => setIsJoining(!isJoining)}
        >
          <Text style={styles.switchText}>
            {isJoining 
              ? 'Want to create your own household instead?' 
              : 'Have an invite code? Join existing household'
            }
          </Text>
        </TouchableOpacity>
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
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
  switchButton: {
    alignItems: 'center',
  },
  switchText: {
    color: '#007AFF',
    fontSize: 14,
  },
});
