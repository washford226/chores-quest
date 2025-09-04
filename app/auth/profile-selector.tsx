import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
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
            onPress: (pin) => {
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
              onPress: (pin) => {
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
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#34C759" />
          <ThemedText style={styles.loadingText}>Loading profiles...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.title}>🏰 {householdName}</ThemedText>
          <ThemedText style={styles.subtitle}>Who's ready for some quests?</ThemedText>
        </View>

        {/* Profile Grid */}
        <View style={styles.profileGrid}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#34C759" />
              <ThemedText style={styles.loadingText}>Loading profiles...</ThemedText>
            </View>
          ) : profiles.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>
                No profiles found. Ask a parent to create profiles for this household.
              </ThemedText>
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
              onPress={() => handleProfileSelect(profile)}
            >
              <View style={styles.avatarContainer}>
                <ThemedText style={styles.avatar}>{profile.avatar_emoji}</ThemedText>
                {profile.role === 'admin' && (
                  <View style={styles.crownBadge}>
                    <ThemedText style={styles.crown}>👑</ThemedText>
                  </View>
                )}
              </View>
              <ThemedText style={styles.profileName}>{profile.display_name}</ThemedText>
              <ThemedText style={styles.profileType}>
                {profile.profile_type === 'parent' ? 'Parent' : 'Adventurer'}
              </ThemedText>
            </TouchableOpacity>
          ))
          )}

          {/* Add Profile Button */}
          <TouchableOpacity style={styles.addProfileCard} onPress={handleAddProfile}>
            <View style={styles.addIconContainer}>
              <ThemedText style={styles.addIcon}>➕</ThemedText>
            </View>
            <ThemedText style={styles.addProfileText}>Add Profile</ThemedText>
            <ThemedText style={styles.addProfileSubtext}>Ask a parent</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.switchButton} onPress={handleSwitchHousehold}>
            <ThemedText style={styles.switchButtonText}>🔄 Switch Household</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.manageButton} 
            onPress={() => router.push('/auth/household-settings' as any)}
          >
            <ThemedText style={styles.manageButtonText}>⚙️ Manage Household</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.signOutButton} 
            onPress={handleSignOut}
          >
            <ThemedText style={styles.signOutButtonText}>🚪 Sign Out</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Instructions */}
        <View style={styles.instructions}>
          <ThemedText style={styles.instructionText}>
            👆 Tap your profile to start your adventure!
          </ThemedText>
          <ThemedText style={styles.instructionSubtext}>
            Parents need a PIN to access parent mode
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
