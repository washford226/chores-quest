import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useAuthStore, useUserStore } from '../../lib/store';
import { Profile, supabase } from '../../lib/supabase';

export default function ProfileSelectorScreen() {
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const setActiveProfile = useUserStore(state => state.setActiveProfile);
  const currentHouseholdId = useUserStore(state => state.currentHouseholdId);
  const clearUserData = useUserStore(state => state.clearUserData);
  const setAuthenticated = useAuthStore(state => state.setAuthenticated);
  
  // Use current household name or fallback
  const householdName = 'Your Household'; // TODO: Load household name if needed

  useEffect(() => {
    loadHouseholdProfiles();
  }, [currentHouseholdId]);

  // Reload profiles when screen comes into focus (e.g., after adding/editing profiles)
  useFocusEffect(
    useCallback(() => {
      if (!loading) {
        loadHouseholdProfiles();
      }
    }, [loading, currentHouseholdId])
  );

  const loadHouseholdProfiles = async () => {
    if (!currentHouseholdId) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', currentHouseholdId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      setProfiles(data || []);
    } catch (error) {
      console.error('Error loading profiles:', error);
      Alert.alert('Error', 'Failed to load household profiles');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSelect = async (profile: any) => {
    setSelectedProfile(profile.id);
    
    if (profile.profile_type === 'parent') {
      // For parents, show PIN entry
      Alert.prompt(
        'Enter Parent PIN',
        'Enter your 4-digit PIN to access parent mode',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'OK',
            onPress: (pin: string | undefined) => {
              if (!pin) return;
              // Simple PIN validation - in production, use proper hashing comparison
              const expectedPin = profile.pin_hash?.replace('simple:', '');
              if (pin === expectedPin) {
                // Set active profile and navigate to parent mode
                setActiveProfile(profile);
                router.replace('/(tabs)' as any);
              } else {
                Alert.alert('Incorrect PIN', 'Please try again');
              }
            }
          }
        ],
        'secure-text'
      );
    } else {
      // For kids, go directly to their dashboard (or ask for kid PIN if set)
      if (profile.pin_hash) {
        Alert.prompt(
          `Enter ${profile.display_name}'s PIN`,
          'Enter your personal PIN',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'OK',
              onPress: (pin: string | undefined) => {
                if (!pin) return;
                const expectedPin = profile.pin_hash?.replace('simple:', '');
                if (pin === expectedPin) {
                  setActiveProfile(profile);
                  router.replace('/(tabs)' as any);
                } else {
                  Alert.alert('Incorrect PIN', 'Please try again');
                }
              }
            }
          ],
          'secure-text'
        );
      } else {
        // No PIN required, go straight to kid dashboard
        setActiveProfile(profile);
        router.replace('/(tabs)' as any);
      }
    }
  };

  const handleAddProfile = () => {
    Alert.alert(
      'Add Profile',
      'Ask a parent to help you add a new profile to the household',
      [{ text: 'OK' }]
    );
  };

  const handleSwitchHousehold = () => {
    Alert.alert(
      'Switch Household',
      'Do you want to join a different household?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Join Another Household',
          onPress: () => router.push('/auth/join-household' as any)
        }
      ]
    );
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await supabase.auth.signOut();
              clearUserData();
              setAuthenticated(false);
              router.replace('/auth/index' as any);
            } catch (error) {
              console.error('Error signing out:', error);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <ThemedView style={styles.container} className="flex-1 bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 justify-center items-center">
        <View className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
          <View className="items-center">
            <ThemedText className="text-4xl mb-4">⏳</ThemedText>
            <ThemedText style={styles.loadingText} className="text-lg font-semibold text-gray-700">
              Loading profiles...
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container} className="flex-1 bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100">
      <ScrollView style={styles.scrollView} className="flex-1 px-5" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header} className="pt-16 pb-10 items-center">
          <View className="w-20 h-20 bg-gradient-to-br from-purple-100 to-blue-100 rounded-3xl items-center justify-center shadow-lg mb-6">
            <ThemedText className="text-4xl">🏰</ThemedText>
          </View>
          <ThemedText style={styles.title} className="text-3xl font-bold text-gray-800 mb-2 text-center">
            ✨ {householdName}
          </ThemedText>
          <ThemedText style={styles.subtitle} className="text-lg text-gray-600 text-center leading-6">
            Who's ready for some magical quests today?
          </ThemedText>
        </View>

        {/* Profile Grid */}
        <View style={styles.profileGrid} className="flex-row flex-wrap justify-between mb-10">
          {loading ? (
            <View style={styles.loadingContainer} className="flex-1 items-center justify-center p-10">
              <View className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
                <View className="items-center">
                  <ThemedText className="text-4xl mb-4">⏳</ThemedText>
                  <ThemedText style={styles.loadingText} className="text-lg font-semibold text-gray-700">
                    Loading profiles...
                  </ThemedText>
                </View>
              </View>
            </View>
          ) : profiles.length === 0 ? (
            <View style={styles.emptyContainer} className="flex-1 items-center justify-center p-10">
              <View className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100 items-center">
                <ThemedText className="text-4xl mb-4">👥</ThemedText>
                <ThemedText style={styles.emptyText} className="text-lg font-semibold text-gray-700 text-center leading-6">
                  No profiles found yet
                </ThemedText>
                <ThemedText className="text-gray-500 text-center mt-2 leading-5">
                  Ask a parent to create profiles for this household
                </ThemedText>
              </View>
            </View>
          ) : (
            profiles.map((profile: Profile) => (
            <TouchableOpacity
              key={profile.id}
              style={[
                styles.profileCard,
                profile.profile_type === 'parent' && styles.parentProfileCard,
                selectedProfile === profile.id && styles.selectedProfileCard
              ]}
              className={`bg-white rounded-3xl p-6 w-[47%] mb-4 items-center shadow-xl border border-gray-100 active:scale-95 transition-all ${
                profile.profile_type === 'parent' 
                  ? 'border-2 border-purple-400 bg-gradient-to-br from-purple-50 to-indigo-50' 
                  : selectedProfile === profile.id 
                    ? 'bg-gradient-to-br from-blue-50 to-indigo-50 transform scale-95' 
                    : 'hover:shadow-2xl'
              }`}
              onPress={() => handleProfileSelect(profile)}
            >
              <View style={styles.avatarContainer} className="relative mb-4">
                <View className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-2xl items-center justify-center shadow-sm">
                  <ThemedText style={styles.avatar} className="text-4xl">
                    {profile.avatar_emoji}
                  </ThemedText>
                </View>
                {profile.role === 'admin' && (
                  <View style={styles.crownBadge} className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-2xl items-center justify-center shadow-lg">
                    <ThemedText style={styles.crown} className="text-lg">👑</ThemedText>
                  </View>
                )}
              </View>
              <ThemedText style={styles.profileName} className="text-xl font-bold text-gray-800 mb-1 text-center">
                {profile.display_name}
              </ThemedText>
              <View className={`px-3 py-1 rounded-full ${profile.profile_type === 'parent' ? 'bg-purple-100' : 'bg-blue-100'}`}>
                <ThemedText className={`text-sm font-semibold ${profile.profile_type === 'parent' ? 'text-purple-700' : 'text-blue-700'}`}>
                  {profile.profile_type === 'parent' ? '👨‍👩‍👧‍👦 Parent' : '⚔️ Adventurer'}
                </ThemedText>
              </View>
            </TouchableOpacity>
          ))
          )}

          {/* Add Profile Button */}
          <TouchableOpacity 
            style={styles.addProfileCard} 
            className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl border-2 border-dashed border-gray-300 p-6 w-[47%] mb-4 items-center shadow-sm active:scale-95 transition-all"
            onPress={handleAddProfile}
          >
            <View style={styles.addIconContainer} className="mb-4">
              <View className="w-20 h-20 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl items-center justify-center">
                <ThemedText style={styles.addIcon} className="text-4xl text-green-600">
                  ➕
                </ThemedText>
              </View>
            </View>
            <ThemedText style={styles.addProfileText} className="text-lg font-bold text-gray-600 mb-1 text-center">
              Add Profile
            </ThemedText>
            <ThemedText style={styles.addProfileSubtext} className="text-sm text-gray-500 text-center">
              Ask a parent to help
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomActions} className="mb-8 space-y-3">
          <TouchableOpacity 
            style={styles.switchButton} 
            className="bg-white rounded-2xl p-5 items-center shadow-lg border border-gray-200 active:scale-95 transition-transform"
            onPress={handleSwitchHousehold}
          >
            <ThemedText style={styles.switchButtonText} className="text-lg font-semibold text-gray-700">
              🔄 Switch Household
            </ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.manageButton} 
            className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl p-5 items-center shadow-lg active:scale-95 transition-transform"
            onPress={() => router.push('/auth/household-settings' as any)}
          >
            <ThemedText style={styles.manageButtonText} className="text-lg font-bold text-white">
              ⚙️ Manage Household
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.signOutButton} 
            className="bg-gradient-to-r from-red-500 to-pink-600 rounded-2xl p-5 items-center shadow-lg active:scale-95 transition-transform"
            onPress={handleSignOut}
          >
            <ThemedText style={styles.signOutButtonText} className="text-lg font-bold text-white">
              🚪 Sign Out
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Instructions */}
        <View style={styles.instructions} className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 items-center mb-10 shadow-sm border border-blue-200">
          <View className="flex-row items-center mb-3">
            <ThemedText className="text-2xl mr-2">💫</ThemedText>
            <ThemedText style={styles.instructionText} className="text-lg font-bold text-blue-800">
              Quick Start Guide
            </ThemedText>
          </View>
          <ThemedText className="text-blue-700 text-center mb-2 leading-6">
            👆 Tap your profile card to start your magical adventure!
          </ThemedText>
          <ThemedText style={styles.instructionSubtext} className="text-sm text-blue-600 text-center leading-5">
            🔒 Parents will need to enter their PIN for secure access
          </ThemedText>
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  profileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '47%',
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  parentProfileCard: {
    borderWidth: 2,
    borderColor: '#34C759',
  },
  selectedProfileCard: {
    backgroundColor: '#e8f5e8',
    transform: [{ scale: 0.95 }],
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatar: {
    fontSize: 48,
    textAlign: 'center',
  },
  crownBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFD700',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crown: {
    fontSize: 12,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
    textAlign: 'center',
  },
  profileType: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  addProfileCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#e1e5e9',
    borderStyle: 'dashed',
    padding: 20,
    width: '47%',
    marginBottom: 16,
    alignItems: 'center',
  },
  addIconContainer: {
    marginBottom: 12,
  },
  addIcon: {
    fontSize: 48,
    color: '#6c757d',
    textAlign: 'center',
  },
  addProfileText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
    marginBottom: 4,
    textAlign: 'center',
  },
  addProfileSubtext: {
    fontSize: 12,
    color: '#8e9aaf',
    textAlign: 'center',
  },
  bottomActions: {
    marginBottom: 30,
  },
  switchButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  switchButtonText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  manageButton: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  manageButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  signOutButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  signOutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  instructions: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  instructionText: {
    fontSize: 16,
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 8,
  },
  instructionSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
});
