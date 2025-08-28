import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useCreateHousehold, useJoinHousehold, useUserHouseholds } from '../../lib/queries';
import { useAuthStore, useUserStore } from '../../lib/store';

export default function HomeScreen() {
  const { isAuthenticated, userId } = useAuthStore();
  const { activeMember } = useUserStore();
  const [householdName, setHouseholdName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const { data: householdMembers, isLoading: householdsLoading } = useUserHouseholds();
  const createHouseholdMutation = useCreateHousehold();
  const joinHouseholdMutation = useJoinHousehold();

  // Redirect to auth if not authenticated  
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/auth/login' as any);
    }
  }, [isAuthenticated]);

  const handleCreateHousehold = () => {
    if (!householdName.trim() || !displayName.trim()) {
      Alert.alert('Error', 'Please enter both household name and your display name');
      return;
    }

    createHouseholdMutation.mutate(
      { 
        name: householdName.trim(),
        displayName: displayName.trim()
      },
      {
        onSuccess: () => {
          setHouseholdName('');
          setDisplayName('');
          Alert.alert('Success', 'Household created successfully!');
        },
        onError: (error) => {
          console.error('Create household error:', error);
          Alert.alert('Error', 'Failed to create household');
        }
      }
    );
  };

  const handleJoinHousehold = () => {
    if (!inviteCode.trim() || !displayName.trim()) {
      Alert.alert('Error', 'Please enter both invite code and your display name');
      return;
    }

    joinHouseholdMutation.mutate(
      {
        inviteCode: inviteCode.trim(),
        displayName: displayName.trim()
      },
      {
        onSuccess: () => {
          setInviteCode('');
          Alert.alert('Success', 'Joined household successfully!');
        },
        onError: (error) => {
          console.error('Join household error:', error);
          Alert.alert('Error', 'Failed to join household. Check your invite code.');
        }
      }
    );
  };

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>
          Welcome to Chores Quest!
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Please sign in to start managing your household chores.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="title" style={styles.title}>
          Chores Quest
        </ThemedText>
        
        <ThemedText style={styles.welcome}>
          Welcome back! {activeMember ? `Playing as: ${activeMember.display_name}` : 'Select a household to start'}
        </ThemedText>

        {/* User's Households */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Your Households
          </ThemedText>
          
          {householdsLoading ? (
            <ThemedText>Loading households...</ThemedText>
          ) : householdMembers && householdMembers.length > 0 ? (
            householdMembers.map((member) => (
              <ThemedView key={member.id} style={styles.householdCard}>
                <ThemedText type="defaultSemiBold">
                  {member.households?.name || 'Unknown Household'}
                </ThemedText>
                <ThemedText style={styles.memberInfo}>
                  Playing as: {member.display_name} ({member.role})
                </ThemedText>
                <ThemedText style={styles.inviteCode}>
                  Invite Code: {member.households?.invite_code || 'N/A'}
                </ThemedText>
              </ThemedView>
            ))
          ) : (
            <ThemedText>No households yet. Create or join one below!</ThemedText>
          )}
        </ThemedView>

        {/* Create Household */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Create New Household
          </ThemedText>
          
          <View style={styles.inputContainer}>
            <ThemedText>Household Name:</ThemedText>
            <View style={styles.input}>
              <ThemedText>{householdName || 'Tap to set name...'}</ThemedText>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <ThemedText>Your Display Name:</ThemedText>
            <View style={styles.input}>
              <ThemedText>{displayName || 'Tap to set display name...'}</ThemedText>
            </View>
          </View>
          
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleCreateHousehold}
            disabled={createHouseholdMutation.isPending}
          >
            <ThemedText style={styles.buttonText}>
              {createHouseholdMutation.isPending ? 'Creating...' : 'Create Household'}
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        {/* Join Household */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Join Existing Household
          </ThemedText>
          
          <View style={styles.inputContainer}>
            <ThemedText>Invite Code:</ThemedText>
            <View style={styles.input}>
              <ThemedText>{inviteCode || 'Tap to enter invite code...'}</ThemedText>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <ThemedText>Your Display Name:</ThemedText>
            <View style={styles.input}>
              <ThemedText>{displayName || 'Tap to set display name...'}</ThemedText>
            </View>
          </View>
          
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={handleJoinHousehold}
            disabled={joinHouseholdMutation.isPending}
          >
            <ThemedText style={styles.buttonText}>
              {joinHouseholdMutation.isPending ? 'Joining...' : 'Join Household'}
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        {/* Instructions */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            How it works:
          </ThemedText>
          <ThemedText style={styles.instruction}>
            • Create a household to become the parent/admin
          </ThemedText>
          <ThemedText style={styles.instruction}>
            • Share the invite code with family members
          </ThemedText>
          <ThemedText style={styles.instruction}>
            • Complete chores to earn XP and unlock rewards!
          </ThemedText>
          <ThemedText style={styles.instruction}>
            • Each completed chore gives you 10 XP
          </ThemedText>
        </ThemedView>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 20,
  },
  welcome: {
    textAlign: 'center',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
    padding: 15,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  sectionTitle: {
    marginBottom: 15,
  },
  householdCard: {
    padding: 10,
    marginBottom: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  inviteCode: {
    fontSize: 12,
    opacity: 0.8,
    marginTop: 5,
  },
  memberInfo: {
    fontSize: 12,
    opacity: 0.8,
    marginTop: 2,
  },
  inputContainer: {
    marginBottom: 15,
  },
  input: {
    marginTop: 5,
    padding: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    minHeight: 40,
    justifyContent: 'center',
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  instruction: {
    marginBottom: 5,
  },
});
