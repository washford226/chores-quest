import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useFontContext } from '@/contexts/FontContext';
import { useTheme, useThemeColor } from '@/contexts/ThemeContext';
import { useHouseholdRewards } from '../../lib/queries';
import { calculateXPProgress, useAuthStore, useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function ProfileScreen() {
  const { isAuthenticated, setAuthenticated } = useAuthStore();
  const { activeProfile, clearUserData, currentHouseholdId } = useUserStore();
  const [signingOut, setSigningOut] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  
  // Theme system
  const { currentTheme } = useTheme();
  
  // Font system
  const { currentFont } = useFontContext();
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundSecondary = useThemeColor('backgroundSecondary');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const textMuted = useThemeColor('textMuted');
  const borderColor = useThemeColor('border');
  const xpGoldColor = useThemeColor('xpGold');
  const successColor = useThemeColor('success');
  const cardBackgroundColor = useThemeColor('backgroundCard');

  // Load household rewards
  const { data: rewards = [], isLoading: rewardsLoading } = useHouseholdRewards(currentHouseholdId);

  // Create dynamic styles
  const styles = createStyles({
    primaryColor,
    backgroundColor,
    backgroundSecondary,
    backgroundCard,
    textColor,
    textSecondary,
    textMuted,
    borderColor,
    successColor,
  });

  // Calculate XP progress from profile data
  const xpProgress = activeProfile ? calculateXPProgress(activeProfile.total_xp) : null;

  // Get avatar value from either new avatar_id or legacy avatar_emoji
  const getAvatarValue = (profile: any) => {
    return profile?.avatar_id || 'warrior_male'; // Default to warrior_male
  };

  // DEBUG: Log profile data
  console.log('Profile Data:', activeProfile);
  console.log('Avatar ID:', activeProfile?.avatar_id);
  console.log('Avatar Emoji (legacy):', (activeProfile as any)?.avatar_emoji);
  console.log('Using avatar:', getAvatarValue(activeProfile));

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

  const handleThemeSettings = () => {
    router.push('/(tabs)/theme-settings' as any);
  };

  const handleAvatarSelect = async (avatarId: string) => {
    if (!activeProfile) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          avatar_id: avatarId,
          updated_at: new Date().toISOString()
        })
        .eq('id', activeProfile.id);

      if (error) throw error;

      // Update local store
      const updatedProfile = { ...activeProfile, avatar_id: avatarId };
      useUserStore.getState().setActiveProfile(updatedProfile);

      setShowAvatarPicker(false);
      
      // Show success feedback
      Alert.alert('Avatar Updated!', '✨ Your new avatar looks great!');
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update avatar: ' + error.message);
    }
  };

  const handleEditAvatar = () => {
    setShowAvatarPicker(true);
  };

  const handleCustomizeAvatar = () => {
    router.push('/(tabs)/avatar-settings' as any);
  };

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={styles.container}>
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          className="flex-1"
        >
        {/* Character Header */}
        <View style={styles.header} className="items-center pt-8 pb-6">
          <View style={styles.avatarContainer} className="relative mb-4">
            <Avatar 
              avatar={getAvatarValue(activeProfile)} 
              size={96}
              fallbackEmoji="⚔️"
              style={{ backgroundColor: 'transparent' }}
            />
            <TouchableOpacity 
              style={[styles.editAvatarButton, { backgroundColor: primaryColor }]} 
              className="absolute -bottom-1 -right-1 px-2 py-1 rounded-full shadow-md"
              onPress={handleEditAvatar}
            >
              <ThemedText style={styles.editAvatarText} className="text-white text-xs font-semibold">✏️</ThemedText>
            </TouchableOpacity>
          </View>
          <ThemedText style={styles.characterName} className="text-2xl font-bold text-center mb-1">
            {activeProfile?.display_name || 'Adventurer'}
          </ThemedText>
          <ThemedText style={styles.characterTitle} className="text-base text-primary font-semibold mb-1">Chore Champion</ThemedText>
          <ThemedText style={styles.characterLevel} className="text-lg font-bold bg-success/20 px-4 py-1 rounded-full">
            Level {xpProgress?.level || 1}
          </ThemedText>
        </View>

        {/* XP Progress */}
        <ThemedView style={styles.xpCard} themeColor="backgroundCard" className="mx-4 mb-6 p-5 rounded-2xl shadow-lg">
          <View style={styles.xpHeader} className="flex-row justify-between items-center mb-4">
            <ThemedText type="secondary" className="text-base font-medium">Experience Points</ThemedText>
            <ThemedText style={[styles.xpValue, { color: xpGoldColor }]} className="text-xl font-bold">
              {activeProfile?.total_xp || 0} XP
            </ThemedText>
          </View>
          <View style={styles.xpBar} className="h-3 bg-gray-200 rounded-full mb-3 overflow-hidden">
            <View 
              style={[styles.xpProgress, { backgroundColor: xpGoldColor, width: `${(xpProgress?.progress || 0) * 100}%` }]} 
              className="h-full rounded-full transition-all duration-500"
            />
          </View>
          <ThemedText type="muted" style={styles.xpNext} className="text-center text-sm">
            {xpProgress?.nextLevelXP || 100} XP to Level {(xpProgress?.level || 1) + 1}
          </ThemedText>
        </ThemedView>

        {/* Rewards Section */}
        <View style={styles.section} className="mx-4 mb-6">
          <ThemedText type="defaultSemiBold" style={styles.sectionTitle} className="text-xl font-bold mb-3">Available Rewards</ThemedText>
          {rewardsLoading ? (
            <ThemedView style={styles.infoCard} themeColor="backgroundCard" className="p-6 rounded-2xl shadow-sm items-center">
              <ThemedText className="text-5xl mb-3">⏳</ThemedText>
              <ThemedText type="secondary" className="text-base text-center opacity-70">
                Loading rewards...
              </ThemedText>
            </ThemedView>
          ) : rewards.length === 0 ? (
            <ThemedView style={styles.infoCard} themeColor="backgroundCard" className="p-6 rounded-2xl shadow-sm items-center">
              <ThemedText className="text-5xl mb-3">🎁</ThemedText>
              <ThemedText type="secondary" className="text-base text-center opacity-70">
                No rewards available yet. Ask your parents to create some!
              </ThemedText>
            </ThemedView>
          ) : (
            <View className="space-y-3">
              {rewards.slice(0, 3).map((reward) => (
                <ThemedView key={reward.id} style={styles.infoCard} themeColor="backgroundCard" className="p-4 rounded-2xl shadow-sm">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <ThemedText type="default" className="text-base font-semibold mb-1">
                        🎁 {reward.title}
                      </ThemedText>
                      {reward.description && (
                        <ThemedText type="secondary" className="text-sm opacity-70 mb-2">
                          {reward.description}
                        </ThemedText>
                      )}
                      <View className="flex-row items-center">
                        <ThemedText type="secondary" className="text-sm">
                          {reward.reward_type === 'points' ? `${reward.points_required} points` : 
                           `Complete ${reward.completion_period} challenges`}
                        </ThemedText>
                      </View>
                    </View>
                    <View className="ml-4">
                      <View 
                        style={{ backgroundColor: primaryColor }} 
                        className="px-3 py-1 rounded-full"
                      >
                        <ThemedText style={{ color: 'white' }} className="text-xs font-bold">
                          {reward.reward_category.toUpperCase()}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </ThemedView>
              ))}
              {rewards.length > 3 && (
                <TouchableOpacity 
                  onPress={() => router.push('/(rewards)/manage' as any)}
                  style={[styles.actionButton, { backgroundColor: cardBackgroundColor }]} 
                  className="bg-card p-4 rounded-2xl shadow-sm flex-row justify-between items-center"
                >
                  <ThemedText type="default" className="text-base font-medium">
                    View All {rewards.length} Rewards
                  </ThemedText>
                  <Ionicons name="chevron-forward" size={20} color={primaryColor} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Household Info */}
        <View style={styles.section} className="mx-4 mb-6">
          <ThemedText type="defaultSemiBold" style={styles.sectionTitle} className="text-xl font-bold mb-3">Guild Information</ThemedText>
          <ThemedView style={styles.infoCard} themeColor="backgroundCard" className="p-5 rounded-2xl shadow-sm">
            <View style={styles.infoRow} className="flex-row justify-between items-center py-3 border-b border-gray-100">
              <ThemedText type="secondary" className="text-base">Role:</ThemedText>
              <ThemedText type="default" className="text-base font-semibold">
                {activeProfile?.role === 'admin' 
                  ? '👑 Guild Leader' 
                  : activeProfile?.profile_type === 'parent' 
                    ? '⚔️ Guild Officer' 
                    : '🗡️ Adventurer'}
              </ThemedText>
            </View>
            <View style={styles.infoRow} className="flex-row justify-between items-center py-3 border-b border-gray-100">
              <ThemedText type="secondary" className="text-base">Guild Members:</ThemedText>
              <ThemedText type="default" className="text-base font-semibold">-</ThemedText>
            </View>
            <View style={styles.infoRow} className="flex-row justify-between items-center py-3">
              <ThemedText type="secondary" className="text-base">Total XP Earned:</ThemedText>
              <ThemedText type="default" className="text-base font-bold text-primary">{activeProfile?.total_xp || 0}</ThemedText>
            </View>
          </ThemedView>
        </View>

        {/* Account Actions */}
        <View style={styles.section} className="mx-4 mb-6">
          <ThemedText type="defaultSemiBold" style={styles.sectionTitle} className="text-xl font-bold mb-4">Account</ThemedText>
          
          {/* Only show household management for parents */}
          {(activeProfile?.profile_type === 'parent' || activeProfile?.role === 'admin') && (
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: cardBackgroundColor }]} 
              className="bg-card p-4 rounded-2xl mb-3 shadow-sm flex-row justify-between items-center"
              onPress={() => router.push('/(tabs)/household-settings' as any)}
            >
              <ThemedText type="default" className="text-base font-medium">⚙️ Household Settings</ThemedText>
              <Ionicons name="chevron-forward" size={20} color={primaryColor} />
            </TouchableOpacity>
          )}

          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: cardBackgroundColor }]} 
            className="bg-card p-4 rounded-2xl mb-3 shadow-sm flex-row justify-between items-center"
            onPress={() => router.push('/(screens)/app-settings' as any)}
          >
            <ThemedText type="default" className="text-base font-medium">⚙️ App Settings</ThemedText>
            <Ionicons name="chevron-forward" size={20} color={primaryColor} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.themeButton]}
            className="bg-card p-4 rounded-2xl mb-3 shadow-sm"
            onPress={handleThemeSettings}
          >
            <View style={styles.themeButtonContent} className="flex-row items-center">
              <View style={styles.themePreview} className="flex-row mr-4">
                <View style={[styles.themeColorSwatch, { backgroundColor: primaryColor }]} className="w-3 h-3 rounded-full mr-1" />
                <View style={[styles.themeColorSwatch, { backgroundColor: xpGoldColor }]} className="w-3 h-3 rounded-full mr-1" />
                <View style={[styles.themeColorSwatch, { backgroundColor: successColor }]} className="w-3 h-3 rounded-full" />
              </View>
              <View style={styles.themeButtonText} className="flex-1">
                <ThemedText type="default" className="text-base font-medium">🎨 Choose Theme</ThemedText>
                <ThemedText type="muted" style={styles.currentThemeText} className="text-sm opacity-70">
                  Current: {currentTheme.name}
                </ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={20} color={primaryColor} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.fontButton]}
            className="bg-card p-4 rounded-2xl mb-3 shadow-sm"
            onPress={() => router.push('/(tabs)/font-settings' as any)}
          >
            <View style={styles.fontButtonContent} className="flex-row items-center">
              <View style={styles.fontPreview} className="w-10 h-10 bg-gray-100 rounded-lg mr-4 items-center justify-center">
                <ThemedText style={[styles.fontPreviewText, { 
                  fontFamily: currentFont.id !== 'system' ? currentFont.fontFamily.regular : undefined 
                }]} className="text-xl font-bold">
                  Aa
                </ThemedText>
              </View>
              <View style={styles.fontButtonText} className="flex-1">
                <ThemedText type="default" className="text-base font-medium">✍️ Choose Font</ThemedText>
                <ThemedText type="muted" style={styles.currentFontText} className="text-sm opacity-70">
                  Current: {currentFont.displayName}
                </ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={20} color={primaryColor} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: cardBackgroundColor }]} 
            className="bg-card p-4 rounded-2xl mb-3 shadow-sm flex-row justify-between items-center"
            onPress={handleCustomizeAvatar}
          >
            <ThemedText type="default" className="text-base font-medium">🎭 Customize Avatar</ThemedText>
            <Ionicons name="chevron-forward" size={20} color={primaryColor} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.switchUserButton]}
            className="bg-card p-4 rounded-2xl mb-3 shadow-sm border-2"
            onPress={handleSwitchUser}
          >
            <ThemedText style={[styles.actionButtonText, styles.switchUserText]} className="text-base font-semibold text-center">
              🔄 Switch User
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.signOutButton]}
            className="bg-red-50 p-4 rounded-2xl shadow-sm border-2 border-red-200"
            onPress={handleSignOut}
            disabled={signingOut}
          >
            <ThemedText style={[styles.actionButtonText, styles.signOutText]} className="text-base font-semibold text-center text-red-600">
              {signingOut ? '⏳ Signing Out...' : '🚪 Sign Out'}
            </ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </SafeAreaView>
      
      {/* Avatar Picker Modal */}
      {showAvatarPicker && (
        <View style={StyleSheet.absoluteFill} className="bg-black/50 justify-center items-center z-50">
          <ThemedView style={[styles.modalContainer, { backgroundColor: cardBackgroundColor }]} className="m-4 rounded-3xl p-6 max-h-[80%] w-[90%]">
            <View className="flex-row justify-between items-center mb-4">
              <ThemedText type="defaultSemiBold" className="text-xl font-bold">Choose Your Avatar</ThemedText>
              <TouchableOpacity onPress={() => setShowAvatarPicker(false)}>
                <Ionicons name="close" size={24} color={textSecondary} />
              </TouchableOpacity>
            </View>
            
            {/* Simple Avatar Selection */}
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              <View className="flex-row flex-wrap justify-between">
                {[
                  { id: 'warrior_male', name: 'Warrior', unlocked: true },
                  { id: 'archer_male', name: 'Archer', unlocked: false },
                  { id: 'mage_male', name: 'Mage', unlocked: false },
                  { id: 'rouge_male', name: 'Rogue', unlocked: false },
                ].map((avatar) => (
                  <TouchableOpacity
                    key={avatar.id}
                    style={[
                      styles.simpleAvatarCard,
                      { backgroundColor: backgroundCard, borderColor: avatar.id === getAvatarValue(activeProfile) ? primaryColor : borderColor },
                      !avatar.unlocked && { opacity: 0.5 }
                    ]}
                    className="w-[45%] mb-4 p-4 rounded-2xl border-2"
                    onPress={() => {
                      if (avatar.unlocked) {
                        handleAvatarSelect(avatar.id);
                      } else {
                        Alert.alert('Avatar Locked 🔒', 'This avatar will be unlocked as you level up!');
                      }
                    }}
                    disabled={!avatar.unlocked}
                  >
                    <Avatar avatar={avatar.id} size={60} />
                    <ThemedText type="default" className="text-center mt-2 font-semibold">
                      {avatar.name}
                    </ThemedText>
                    {avatar.id === getAvatarValue(activeProfile) && (
                      <ThemedText type="default" style={{ color: primaryColor }} className="text-center text-xs mt-1">
                        ✓ Selected
                      </ThemedText>
                    )}
                    {!avatar.unlocked && (
                      <ThemedText type="muted" className="text-center text-xs mt-1">
                        🔒 Locked
                      </ThemedText>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </ThemedView>
        </View>
      )}
    </ThemedBackground>
  );
}

// Dynamic styles that use theme colors
const createStyles = (colors: {
  primaryColor: string;
  backgroundColor: string;
  backgroundSecondary: string;
  backgroundCard: string;
  textColor: string;
  textSecondary: string;
  textMuted: string;
  borderColor: string;
  successColor: string;
}) => StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor will be set dynamically via theme
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    paddingTop: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
    alignItems: 'center',
    backgroundColor: colors.backgroundCard,
    borderRadius: 60,
    width: 120,
    height: 120,
    justifyContent: 'center',
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  avatar: {
    fontSize: 60,
    textAlign: 'center',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: colors.primaryColor,
    borderRadius: 18,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  editAvatarText: {
    fontSize: 12,
    color: 'white',
  },
  characterName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textColor,
    marginBottom: 6,
    textAlign: 'center',
  },
  characterTitle: {
    fontSize: 18,
    color: colors.successColor,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  characterLevel: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
  },
  xpCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 32,
    marginHorizontal: 4,
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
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
    color: colors.textSecondary,
  },
  xpValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.successColor,
  },
  xpBar: {
    height: 10,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 5,
    marginBottom: 10,
    overflow: 'hidden',
  },
  xpProgress: {
    height: '100%',
    backgroundColor: colors.successColor,
    borderRadius: 5,
  },
  xpNext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 16,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  badgeCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: 12,
    width: '47%',
    alignItems: 'center',
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  badgeEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textColor,
    textAlign: 'center',
    marginBottom: 4,
  },
  badgeDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  rewardCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: colors.textMuted,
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
    color: colors.textColor,
    marginBottom: 4,
  },
  rewardDesc: {
    fontSize: 14,
    color: colors.textSecondary,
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
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderColor,
  },
  infoLabel: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textColor,
  },
  actionButton: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    marginHorizontal: 4,
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 16,
    color: colors.textColor,
    textAlign: 'center',
    fontWeight: '500',
  },
  signOutButton: {
    backgroundColor: '#dc3545',
    marginTop: 12,
    shadowColor: '#dc3545',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  signOutText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  switchUserButton: {
    backgroundColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  switchUserText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  themeButton: {
    backgroundColor: colors.backgroundCard,
  },
  themeButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  themePreview: {
    flexDirection: 'row',
    marginRight: 12,
  },
  themeColorSwatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 4,
  },
  themeButtonText: {
    flex: 1,
  },
  currentThemeText: {
    fontSize: 12,
    marginTop: 2,
  },
  fontButton: {
    backgroundColor: colors.backgroundCard,
  },
  fontButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fontPreview: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryColor + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fontPreviewText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primaryColor,
  },
  fontButtonText: {
    flex: 1,
  },
  currentFontText: {
    fontSize: 12,
    marginTop: 2,
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  tapHintText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalContainer: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 24,
    padding: 24,
    maxHeight: '80%',
    width: '90%',
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  simpleAvatarCard: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
});
