import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

interface Profile {
  id: string;
  display_name: string;
  avatar_emoji: string;
  profile_type: 'parent' | 'kid';
  role?: 'admin' | 'member';
  pin_hash?: string;
  created_at: string;
}

interface Household {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
}

export default function HouseholdSettingsScreen() {
  const [household, setHousehold] = useState<Household | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const currentHouseholdId = useUserStore(state => state.currentHouseholdId);

  useEffect(() => {
    loadHouseholdData();
  }, []);

  // Reload data when screen comes into focus (e.g., after adding a kid)
  useFocusEffect(
    useCallback(() => {
      if (!loading) {
        loadHouseholdData();
      }
    }, [loading])
  );

  const loadHouseholdData = async () => {
    try {
      // Get current household ID from auth state
      if (!currentHouseholdId) {
        Alert.alert('Error', 'No household found. Please sign in again.');
        router.replace('auth/profile-selector' as any);
        return;
      }

      // Load household info
      const { data: householdData, error: householdError } = await supabase
        .from('households')
        .select('*')
        .eq('id', currentHouseholdId)
        .single();

      if (householdError) throw householdError;

      // Load all profiles in household
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', currentHouseholdId)
        .order('created_at', { ascending: true });

      if (profilesError) throw profilesError;

      setHousehold(householdData);
      setProfiles(profilesData || []);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load household data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleShareInviteCode = async () => {
    if (!household) return;

    try {
      await Share.share({
        message: `Join our "${household.name}" household in Chores Quest! Use invite code: ${household.invite_code}`,
        title: 'Join Our Household',
      });
    } catch (error) {
      // User cancelled sharing
    }
  };

  const handleAddKidProfile = () => {
    if (!household) return;
    router.push(`auth/add-edit-kid-profile?householdId=${household.id}` as any);
  };

  const handleEditProfile = (profile: Profile) => {
    router.push(`auth/add-edit-kid-profile?editProfileId=${profile.id}` as any);
  };

  const handleDeleteProfile = (profile: Profile) => {
    Alert.alert(
      'Delete Profile',
      `Are you sure you want to delete ${profile.display_name}'s profile? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('profiles')
                .delete()
                .eq('id', profile.id);

              if (error) throw error;

              Alert.alert('Success', 'Profile deleted successfully');
              loadHouseholdData(); // Reload data
            } catch (error: any) {
              Alert.alert('Error', 'Failed to delete profile: ' + error.message);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={styles.loadingText}>Loading household settings...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {/* Back Button */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <ThemedText style={styles.backButtonText}>← Back</ThemedText>
      </TouchableOpacity>

      <ScrollView style={styles.scrollView}>
        {/* Household Info */}
        {household && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>🏰 Household</ThemedText>
            <View style={styles.card}>
              <ThemedText style={styles.householdName}>{household.name}</ThemedText>
              
              <View style={styles.inviteCodeContainer}>
                <ThemedText style={styles.inviteLabel}>Invite Code:</ThemedText>
                <View style={styles.inviteCodeBox}>
                  <ThemedText style={styles.inviteCode}>{household.invite_code}</ThemedText>
                </View>
              </View>
              
              <TouchableOpacity style={styles.shareButton} onPress={handleShareInviteCode}>
                <ThemedText style={styles.shareButtonText}>📤 Share Invite Code</ThemedText>
              </TouchableOpacity>
              
              <ThemedText style={styles.helperText}>
                Use this code to add this household to other devices
              </ThemedText>
            </View>
          </View>
        )}

        {/* Family Profiles */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>👥 Family Profiles</ThemedText>
            <TouchableOpacity style={styles.addButton} onPress={handleAddKidProfile}>
              <ThemedText style={styles.addButtonText}>+ Add Kid</ThemedText>
            </TouchableOpacity>
          </View>

          {profiles.map((profile) => (
            <View key={profile.id} style={styles.profileCard}>
              <View style={styles.profileInfo}>
                <ThemedText style={styles.profileAvatar}>{profile.avatar_emoji}</ThemedText>
                <View style={styles.profileDetails}>
                  <View style={styles.profileNameRow}>
                    <ThemedText style={styles.profileName}>{profile.display_name}</ThemedText>
                    {profile.role === 'admin' && <ThemedText style={styles.crown}>👑</ThemedText>}
                  </View>
                  <ThemedText style={styles.profileType}>
                    {profile.profile_type === 'parent' ? 'Parent' : 'Kid'} 
                    {profile.pin_hash ? ' • Has PIN' : ' • No PIN'}
                  </ThemedText>
                </View>
              </View>

              {profile.profile_type === 'kid' && (
                <View style={styles.profileActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => handleEditProfile(profile)}
                  >
                    <ThemedText style={styles.editButtonText}>Edit</ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteProfile(profile)}
                  >
                    <ThemedText style={styles.deleteButtonText}>Delete</ThemedText>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Household Actions */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>⚙️ Household Settings</ThemedText>
          
          <TouchableOpacity style={styles.actionButton}>
            <ThemedText style={styles.actionButtonText}>✏️ Edit Household Name</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton}>
            <ThemedText style={styles.actionButtonText}>🔄 Generate New Invite Code</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.actionButton, styles.dangerButton]}>
            <ThemedText style={[styles.actionButtonText, styles.dangerText]}>
              ⚠️ Delete Household
            </ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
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
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 100 : 80,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  householdName: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  inviteCodeContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  inviteLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  inviteCodeBox: {
    backgroundColor: '#f0f8ff',
    borderWidth: 2,
    borderColor: '#34C759',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  inviteCode: {
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 2,
    color: '#34C759',
  },
  shareButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  shareButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  helperText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  profileCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileAvatar: {
    fontSize: 30,
    marginRight: 15,
  },
  profileDetails: {
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  crown: {
    fontSize: 16,
    marginLeft: 5,
  },
  profileType: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  profileActions: {
    flexDirection: 'row',
  },
  editButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
  },
  editButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  actionButton: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  actionButtonText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  dangerButton: {
    borderColor: '#FF3B30',
  },
  dangerText: {
    color: '#FF3B30',
  },
  bottomPadding: {
    height: 50,
  },
});
