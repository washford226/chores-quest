import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { supabase } from '../../lib/supabase';
import { useAppState, useCurrentHousehold, useCurrentProfile } from '../../store/appState';

export default function ProfileScreen() {
  const currentProfile = useCurrentProfile();
  const currentHousehold = useCurrentHousehold();
  const { signOut } = useAppState();
  const [signingOut, setSigningOut] = useState(false);

  // Mock data - these will come from your database later
  const mockProfile = {
    level: 7,
    currentXP: 1250,
    xpToNextLevel: 250,
    totalXPEarned: 2100,
    avatar: 'Wizard', // This will be customizable later
    title: 'Chore Champion',
    badges: [
      { id: '1', name: 'First Quest', emoji: 'Star', description: 'Completed your first chore' },
      { id: '2', name: 'Streak Master', emoji: 'Fire', description: 'Maintained a 7-day streak' },
      { id: '3', name: 'Team Player', emoji: 'Team', description: 'Helped with extra chores' },
      { id: '4', name: 'Early Bird', emoji: 'Sun', description: 'Completed morning chores' },
    ],
    unlockedRewards: [
      { id: '1', name: 'Extra Screen Time', description: '30 minutes bonus', used: false },
      { id: '2', name: 'Choose Dinner', description: 'Pick the family meal', used: true },
      { id: '3', name: 'Stay Up Late', description: '1 hour past bedtime', used: false },
    ]
  };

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
              await supabase.auth.signOut();
              router.replace('/auth' as any);
            } catch (error: any) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            } finally {
              setSigningOut(false);
            }
          }
        }
      ]
    );
  };

  const handleUseReward = (rewardId: string, rewardName: string) => {
    Alert.alert(
      'Use Reward',
      `Do you want to redeem "${rewardName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Redeem',
          onPress: () => {
            // TODO: Implement reward redemption
            Alert.alert('Redeemed!', `"${rewardName}" has been redeemed. Enjoy!`);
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
            <ThemedText style={styles.avatar}>{mockProfile.avatar}</ThemedText>
            <TouchableOpacity style={styles.editAvatarButton}>
              <ThemedText style={styles.editAvatarText}>Edit</ThemedText>
            </TouchableOpacity>
          </View>
          <ThemedText style={styles.characterName}>
            {currentProfile?.display_name || 'Adventurer'}
          </ThemedText>
          <ThemedText style={styles.characterTitle}>{mockProfile.title}</ThemedText>
          <ThemedText style={styles.characterLevel}>Level {mockProfile.level}</ThemedText>
        </View>

        {/* XP Progress */}
        <View style={styles.xpCard}>
          <View style={styles.xpHeader}>
            <ThemedText style={styles.xpLabel}>Experience Points</ThemedText>
            <ThemedText style={styles.xpValue}>{mockProfile.currentXP} XP</ThemedText>
          </View>
          <View style={styles.xpBar}>
            <View style={[styles.xpProgress, { width: '83%' }]} />
          </View>
          <ThemedText style={styles.xpNext}>
            {mockProfile.xpToNextLevel} XP to Level {mockProfile.level + 1}
          </ThemedText>
        </View>

        {/* Badges Section */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Achievement Badges</ThemedText>
          <View style={styles.badgesGrid}>
            {mockProfile.badges.map((badge) => (
              <TouchableOpacity key={badge.id} style={styles.badgeCard}>
                <ThemedText style={styles.badgeEmoji}>{badge.emoji}</ThemedText>
                <ThemedText style={styles.badgeName}>{badge.name}</ThemedText>
                <ThemedText style={styles.badgeDesc}>{badge.description}</ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Rewards Section */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Unlocked Rewards</ThemedText>
          {mockProfile.unlockedRewards.map((reward) => (
            <View key={reward.id} style={styles.rewardCard}>
              <View style={styles.rewardInfo}>
                <ThemedText style={styles.rewardName}>{reward.name}</ThemedText>
                <ThemedText style={styles.rewardDesc}>{reward.description}</ThemedText>
              </View>
              {!reward.used ? (
                <TouchableOpacity 
                  style={styles.redeemButton}
                  onPress={() => handleUseReward(reward.id, reward.name)}
                >
                  <ThemedText style={styles.redeemButtonText}>Redeem</ThemedText>
                </TouchableOpacity>
              ) : (
                <View style={styles.usedBadge}>
                  <ThemedText style={styles.usedBadgeText}>Used</ThemedText>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Household Info */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Guild Information</ThemedText>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Role:</ThemedText>
              <ThemedText style={styles.infoValue}>
                {currentProfile?.role === 'admin' 
                  ? 'Guild Leader' 
                  : currentProfile?.profile_type === 'parent' 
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
              <ThemedText style={styles.infoValue}>{mockProfile.totalXPEarned}</ThemedText>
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
});
