import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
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
  created_at: string;
}

export default function HouseholdSettingsScreen() {
  const [household, setHousehold] = useState<Household | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const { currentHouseholdId, activeProfile } = useUserStore();

  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const borderColor = useThemeColor('border');
  const successColor = useThemeColor('success');
  const errorColor = useThemeColor('error');

  // Check if current user is parent/admin
  const isParentOrAdmin = activeProfile?.profile_type === 'parent' || activeProfile?.role === 'admin';

  useEffect(() => {
    // Redirect non-parents/non-admins away from this screen
    if (!isParentOrAdmin) {
      Alert.alert('Access Denied', 'Only parents can access household settings.');
      router.replace('/(tabs)' as any);
      return;
    }
    loadHouseholdData();
  }, [isParentOrAdmin]);

  // Reload data when screen comes into focus (e.g., after adding a kid)
  useFocusEffect(
    useCallback(() => {
      if (!loading && isParentOrAdmin) {
        loadHouseholdData();
      }
    }, [loading, isParentOrAdmin])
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

  const handleAddKidProfile = () => {
    if (!household) return;
    router.push(`/auth/add-edit-kid-profile?householdId=${household.id}` as any);
  };

  const handleEditProfile = (profile: Profile) => {
    router.push(`/auth/add-edit-kid-profile?editProfileId=${profile.id}` as any);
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

  const styles = createStyles({
    primaryColor,
    backgroundColor,
    backgroundCard,
    textColor,
    textSecondary,
    borderColor,
    successColor,
    errorColor,
  });

  if (loading) {
    return (
      <ThemedBackground overlay={true} overlayOpacity={0.1}>
        <SafeAreaView style={styles.container}>
          <View style={styles.loadingContainer}>
            <ThemedText style={styles.loadingText}>Loading household settings...</ThemedText>
          </View>
        </SafeAreaView>
      </ThemedBackground>
    );
  }

  if (!isParentOrAdmin) {
    return null;
  }

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: borderColor }]} className="flex-row items-center px-4 py-3 border-b">
          <ThemedText style={[styles.headerTitle, { color: textColor }]} className="text-2xl font-bold flex-1">
            ⚙️ Household Settings
          </ThemedText>
        </View>

        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Family Profiles */}
          <View style={styles.section}>
            <View style={styles.sectionHeader} className="flex-row justify-between items-center mb-4">
              <ThemedText style={[styles.sectionTitle, { color: textColor }]} className="text-xl font-bold">
                👥 Family Profiles
              </ThemedText>
              <TouchableOpacity 
                style={[styles.addButton, { backgroundColor: successColor }]} 
                className="px-4 py-2 rounded-xl"
                onPress={handleAddKidProfile}
              >
                <ThemedText style={styles.addButtonText} className="text-white text-sm font-bold">
                  + Add Kid
                </ThemedText>
              </TouchableOpacity>
            </View>

            {profiles.map((profile) => (
              <ThemedView key={profile.id} style={[styles.profileCard, { backgroundColor: backgroundCard, borderColor }]} className="rounded-xl p-4 mb-3 border">
                <View style={styles.profileInfo} className="flex-row items-center flex-1">
                  <Avatar 
                    avatar={profile.avatar_emoji} 
                    size={48}
                    style={{ marginRight: 12 }}
                  />
                  <View style={styles.profileDetails} className="flex-1">
                    <View style={styles.profileNameRow} className="flex-row items-center mb-1">
                      <ThemedText style={[styles.profileName, { color: textColor }]} className="text-lg font-bold">
                        {profile.display_name}
                      </ThemedText>
                      {profile.role === 'admin' && (
                        <View className="ml-2 bg-yellow-100 px-2 py-1 rounded-full">
                          <ThemedText className="text-yellow-700 text-xs">👑</ThemedText>
                        </View>
                      )}
                    </View>
                    <View className="flex-row items-center">
                      <View className={`px-2 py-1 rounded-full mr-2 ${profile.profile_type === 'parent' ? 'bg-purple-100' : 'bg-green-100'}`}>
                        <ThemedText className={`text-xs font-semibold ${profile.profile_type === 'parent' ? 'text-purple-700' : 'text-green-700'}`}>
                          {profile.profile_type === 'parent' ? 'Parent' : 'Kid'}
                        </ThemedText>
                      </View>
                      <View className={`px-2 py-1 rounded-full ${profile.pin_hash ? 'bg-blue-100' : 'bg-gray-100'}`}>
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
                      style={[styles.editButton, { backgroundColor: primaryColor }]}
                      className="px-3 py-2 rounded-lg mr-2"
                      onPress={() => handleEditProfile(profile)}
                    >
                      <ThemedText style={styles.editButtonText} className="text-white text-xs font-semibold">
                        ✏️ Edit
                      </ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.deleteButton, { backgroundColor: errorColor }]}
                      className="px-3 py-2 rounded-lg"
                      onPress={() => handleDeleteProfile(profile)}
                    >
                      <ThemedText style={styles.deleteButtonText} className="text-white text-xs font-semibold">
                        🗑️ Delete
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                )}
              </ThemedView>
            ))}
          </View>

          {/* Household Actions */}
          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: textColor }]} className="text-xl font-bold mb-4">
              ⚙️ Advanced Settings
            </ThemedText>
            
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: backgroundCard, borderColor }]}
              className="p-4 rounded-xl mb-3 border"
            >
              <ThemedText style={[styles.actionButtonText, { color: textColor }]} className="text-base font-semibold text-center">
                ✏️ Edit Household Name
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

// Create dynamic styles
const createStyles = (colors: {
  primaryColor: string;
  backgroundColor: string;
  backgroundCard: string;
  textColor: string;
  textSecondary: string;
  borderColor: string;
  successColor: string;
  errorColor: string;
}) => StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textColor,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginVertical: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  card: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  householdName: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  addButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  profileCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileDetails: {
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  profileName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileActions: {
    flexDirection: 'row',
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  editButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  actionButton: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});