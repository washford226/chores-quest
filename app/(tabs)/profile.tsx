import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { calculateXPProgress, useAuthStore, useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function ProfileScreen() {
  const { isAuthenticated, setAuthenticated } = useAuthStore();
  const { activeProfile, clearUserData } = useUserStore();
  const [signingOut, setSigningOut] = useState(false);

  // Calculate XP progress from profile data
  const xpProgress = activeProfile ? calculateXPProgress(activeProfile.total_xp) : null;

  const handleSignOut = async () => {
    if (signingOut) return;
    
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            setSigningOut(true);
            try {
              // Clear the user data first
              clearUserData();
              
              // Sign out from Supabase
              await supabase.auth.signOut();
              
              // Clear auth state
              setAuthenticated(false);
              
              // Navigate to auth screen
              router.replace('auth' as any);
            } catch (error: any) {
              console.error('Sign out error:', error);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            } finally {
              setSigningOut(false);
            }
          }
        }
      ]
    );
  };

  const handleSwitchUser = () => {
    Alert.alert(
      'Switch User',
      'Switch to a different profile in your household?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Switch User',
          onPress: () => {
            // Navigate to profile selector to choose different user
            router.replace('auth/profile-selector' as any);
          }
        }
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Character Header */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <ThemedText style={styles.avatar}>{activeProfile?.avatar_emoji || 'User'}</ThemedText>
            <TouchableOpacity style={styles.editAvatarButton}>
              <ThemedText style={styles.editAvatarText}>Edit</ThemedText>
            </TouchableOpacity>
          </View>
          <ThemedText style={styles.characterName}>
            {activeProfile?.display_name || 'Adventurer'}
          </ThemedText>
          <ThemedText style={styles.characterTitle}>Chore Champion</ThemedText>
          <ThemedText style={styles.characterLevel}>Level {xpProgress?.level || 1}</ThemedText>
        </View>

        {/* XP Progress */}
        <View style={styles.xpCard}>
          <View style={styles.xpHeader}>
            <ThemedText style={styles.xpLabel}>Experience Points</ThemedText>
            <ThemedText style={styles.xpValue}>{activeProfile?.total_xp || 0} XP</ThemedText>
          </View>
          <View style={styles.xpBar}>
            <View style={[styles.xpProgress, { width: `${(xpProgress?.progress || 0) * 100}%` }]} />
          </View>
          <ThemedText style={styles.xpNext}>
            {xpProgress?.nextLevelXP || 100} XP to Level {(xpProgress?.level || 1) + 1}
          </ThemedText>
        </View>

        {/* Badges Section */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Achievement Badges</ThemedText>
          <View style={styles.infoCard}>
            <ThemedText style={styles.infoValue}>
              Complete chores to earn achievement badges!
            </ThemedText>
          </View>
        </View>

        {/* Rewards Section */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Available Rewards</ThemedText>
          <View style={styles.infoCard}>
            <ThemedText style={styles.infoValue}>
              Earn points to unlock rewards set by your parents!
            </ThemedText>
          </View>
        </View>

        {/* Household Info */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Guild Information</ThemedText>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Role:</ThemedText>
              <ThemedText style={styles.infoValue}>
                {activeProfile?.role === 'admin' 
                  ? 'Guild Leader' 
                  : activeProfile?.profile_type === 'parent' 
                    ? 'Guild Officer' 
                    : 'Adventurer'}
              </ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Guild Members:</ThemedText>
              <ThemedText style={styles.infoValue}>-</ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Total XP Earned:</ThemedText>
              <ThemedText style={styles.infoValue}>{activeProfile?.total_xp || 0}</ThemedText>
            </View>
          </View>
        </View>

        {/* Account Actions */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Account</ThemedText>
          
          <TouchableOpacity style={styles.actionButton}>
            <ThemedText style={styles.actionButtonText}>Manage Household Invites</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton}>
            <ThemedText style={styles.actionButtonText}>App Settings</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton}>
            <ThemedText style={styles.actionButtonText}>Customize Avatar</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.switchUserButton]}
            onPress={handleSwitchUser}
          >
            <ThemedText style={[styles.actionButtonText, styles.switchUserText]}>
              🔄 Switch User
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.signOutButton]}
            onPress={handleSignOut}
            disabled={signingOut}
          >
            <ThemedText style={[styles.actionButtonText, styles.signOutText]}>
              {signingOut ? 'Signing Out...' : 'Sign Out'}
            </ThemedText>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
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
    paddingBottom: 30,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    fontSize: 80,
    textAlign: 'center',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    backgroundColor: '#34C759',
    borderRadius: 15,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editAvatarText: {
    fontSize: 14,
  },
  characterName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  characterTitle: {
    fontSize: 16,
    color: '#34C759',
    fontWeight: '600',
    marginBottom: 4,
  },
  characterLevel: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  xpCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  xpLabel: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  xpValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#34C759',
  },
  xpBar: {
    height: 8,
    backgroundColor: '#e9ecef',
    borderRadius: 4,
    marginBottom: 8,
  },
  xpProgress: {
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 4,
  },
  xpNext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  badgeCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    width: '47%',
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
  badgeEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 4,
  },
  badgeDesc: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  rewardCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  rewardInfo: {
    flex: 1,
  },
  rewardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  rewardDesc: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  redeemButton: {
    backgroundColor: '#34C759',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  redeemButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  usedBadge: {
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  usedBadgeText: {
    color: '#7f8c8d',
    fontSize: 14,
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f4',
  },
  infoLabel: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  actionButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 16,
    color: '#2c3e50',
    textAlign: 'center',
  },
  signOutButton: {
    backgroundColor: '#dc3545',
    marginTop: 8,
  },
  signOutText: {
    color: 'white',
    fontWeight: '600',
  },
  switchUserButton: {
    backgroundColor: '#007AFF',
  },
  switchUserText: {
    color: 'white',
    fontWeight: '600',
  },
});
