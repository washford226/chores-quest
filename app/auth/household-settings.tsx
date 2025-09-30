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
      <ThemedView style={styles.container} className="flex-1 bg-gradient-to-br from-blue-50 to-indigo-100 justify-center items-center">
        <View className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
          <View className="items-center">
            <ThemedText className="text-2xl mb-4">⏳</ThemedText>
            <ThemedText style={styles.loadingText} className="text-lg font-semibold text-gray-700">
              Loading household settings...
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container} className="flex-1 bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Back Button */}
      <TouchableOpacity
        style={styles.backButton}
        className="absolute top-12 left-5 z-10 p-3 rounded-2xl bg-white shadow-lg border border-gray-200"
        onPress={() => router.back()}
      >
        <ThemedText style={styles.backButtonText} className="text-lg font-semibold text-blue-600">
          ← Back
        </ThemedText>
      </TouchableOpacity>

      <ScrollView style={styles.scrollView} className="flex-1 px-5" contentContainerStyle={{ paddingTop: Platform.OS === 'ios' ? 100 : 80, paddingBottom: 50 }}>
        {/* Household Info */}
        {household && (
          <View style={styles.section} className="mb-8">
            <ThemedText style={styles.sectionTitle} className="text-2xl font-bold text-gray-800 mb-4">
              🏰 Household
            </ThemedText>
            <View style={styles.card} className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100">
              <ThemedText style={styles.householdName} className="text-3xl font-bold text-center mb-6 text-gray-800">
                {household.name}
              </ThemedText>
              
              <View style={styles.inviteCodeContainer} className="items-center mb-6">
                <ThemedText style={styles.inviteLabel} className="text-lg font-semibold text-gray-600 mb-3">
                  📨 Invite Code:
                </ThemedText>
                <View style={styles.inviteCodeBox} className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-400 rounded-2xl px-6 py-4 shadow-sm">
                  <ThemedText style={styles.inviteCode} className="text-3xl font-bold text-green-600 tracking-wider">
                    {household.invite_code}
                  </ThemedText>
                </View>
              </View>
              
              <TouchableOpacity 
                style={styles.shareButton} 
                className="bg-gradient-to-r from-blue-500 to-indigo-600 p-4 rounded-2xl items-center mb-4 shadow-lg active:scale-95 transition-transform"
                onPress={handleShareInviteCode}
              >
                <ThemedText style={styles.shareButtonText} className="text-white text-lg font-bold">
                  📤 Share Invite Code
                </ThemedText>
              </TouchableOpacity>
              
              <View className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <ThemedText style={styles.helperText} className="text-center text-sm text-blue-700 leading-5">
                  💡 Use this code to add this household to other devices and invite family members
                </ThemedText>
              </View>
            </View>
          </View>
        )}

        {/* Family Profiles */}
        <View style={styles.section} className="mb-8">
          <View style={styles.sectionHeader} className="flex-row justify-between items-center mb-4">
            <ThemedText style={styles.sectionTitle} className="text-2xl font-bold text-gray-800">
              👥 Family Profiles
            </ThemedText>
            <TouchableOpacity 
              style={styles.addButton} 
              className="bg-gradient-to-r from-green-500 to-emerald-600 px-5 py-3 rounded-2xl shadow-lg active:scale-95 transition-transform"
              onPress={handleAddKidProfile}
            >
              <ThemedText style={styles.addButtonText} className="text-white text-sm font-bold">
                + Add Kid
              </ThemedText>
            </TouchableOpacity>
          </View>

          {profiles.map((profile) => (
            <View key={profile.id} style={styles.profileCard} className="bg-white rounded-2xl p-5 mb-4 flex-row justify-between items-center shadow-lg border border-gray-100">
              <View style={styles.profileInfo} className="flex-row items-center flex-1">
                <View className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-2xl items-center justify-center mr-4 shadow-sm">
                  <ThemedText style={styles.profileAvatar} className="text-3xl">
                    {profile.avatar_emoji}
                  </ThemedText>
                </View>
                <View style={styles.profileDetails} className="flex-1">
                  <View style={styles.profileNameRow} className="flex-row items-center mb-1">
                    <ThemedText style={styles.profileName} className="text-xl font-bold text-gray-800">
                      {profile.display_name}
                    </ThemedText>
                    {profile.role === 'admin' && (
                      <View className="ml-2 bg-yellow-100 px-2 py-1 rounded-full">
                        <ThemedText style={styles.crown} className="text-lg">👑</ThemedText>
                      </View>
                    )}
                  </View>
                  <View className="flex-row items-center">
                    <View className={`px-3 py-1 rounded-full mr-2 ${profile.profile_type === 'parent' ? 'bg-purple-100' : 'bg-green-100'}`}>
                      <ThemedText className={`text-xs font-semibold ${profile.profile_type === 'parent' ? 'text-purple-700' : 'text-green-700'}`}>
                        {profile.profile_type === 'parent' ? 'Parent' : 'Kid'}
                      </ThemedText>
                    </View>
                    <View className={`px-3 py-1 rounded-full ${profile.pin_hash ? 'bg-blue-100' : 'bg-gray-100'}`}>
                      <ThemedText className={`text-xs font-semibold ${profile.pin_hash ? 'text-blue-700' : 'text-gray-600'}`}>
                        {profile.pin_hash ? '🔒 Has PIN' : '🔓 No PIN'}
                      </ThemedText>
                    </View>
                  </View>
                </View>
              </View>

              {profile.profile_type === 'kid' && (
                <View style={styles.profileActions} className="flex-row">
                  <TouchableOpacity
                    style={styles.editButton}
                    className="bg-blue-500 px-4 py-2 rounded-xl mr-2 shadow-sm active:scale-95 transition-transform"
                    onPress={() => handleEditProfile(profile)}
                  >
                    <ThemedText style={styles.editButtonText} className="text-white text-sm font-semibold">
                      ✏️ Edit
                    </ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    className="bg-red-500 px-4 py-2 rounded-xl shadow-sm active:scale-95 transition-transform"
                    onPress={() => handleDeleteProfile(profile)}
                  >
                    <ThemedText style={styles.deleteButtonText} className="text-white text-sm font-semibold">
                      🗑️ Delete
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Household Actions */}
        <View style={styles.section} className="mb-8">
          <ThemedText style={styles.sectionTitle} className="text-2xl font-bold text-gray-800 mb-4">
            ⚙️ Household Settings
          </ThemedText>
          
          <TouchableOpacity 
            style={styles.actionButton}
            className="bg-white p-5 rounded-2xl mb-4 border border-gray-200 shadow-sm active:scale-95 transition-transform"
          >
            <ThemedText style={styles.actionButtonText} className="text-lg font-semibold text-gray-700 text-center">
              ✏️ Edit Household Name
            </ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            className="bg-white p-5 rounded-2xl mb-4 border border-gray-200 shadow-sm active:scale-95 transition-transform"
          >
            <ThemedText style={styles.actionButtonText} className="text-lg font-semibold text-gray-700 text-center">
              🔄 Generate New Invite Code
            </ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.dangerButton]}
            className="bg-red-50 p-5 rounded-2xl border-2 border-red-300 shadow-sm active:scale-95 transition-transform"
          >
            <ThemedText style={[styles.actionButtonText, styles.dangerText]} className="text-lg font-semibold text-red-600 text-center">
              ⚠️ Delete Household
            </ThemedText>
          </TouchableOpacity>
        </View>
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
