import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { AvatarPicker } from '@/components/AvatarPicker';
import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function AvatarSettings() {
  const { activeProfile } = useUserStore();
  const [isUpdating, setIsUpdating] = useState(false);
  
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const textColor = useThemeColor('text');
  const cardBackgroundColor = useThemeColor('backgroundCard');
  const successColor = useThemeColor('success');
  const borderColor = useThemeColor('border');

  // Debug logging
  console.log('AvatarSettings - activeProfile:', activeProfile);
  console.log('AvatarSettings - avatar_id:', activeProfile?.avatar_id);

  const handleBack = () => {
    router.push('/(tabs)/profile' as any);
  };

  const handleAvatarSelect = async (avatarId: string) => {
    if (!activeProfile || isUpdating) return;

    setIsUpdating(true);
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
      
      // Show success feedback
      Alert.alert('Avatar Updated!', '✨ Your new avatar looks great!');
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update avatar: ' + error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['left', 'right', 'bottom']}>
        {/* Custom Back Button */}
        <View style={styles.topSection}>
          <TouchableOpacity onPress={handleBack} style={[styles.backButton, { backgroundColor: cardBackgroundColor }]}>
            <Ionicons name="chevron-back" size={24} color={primaryColor} />
          </TouchableOpacity>
          <ThemedText style={[styles.title, { color: textColor }]}>
            🎭 Avatar Settings
          </ThemedText>
        </View>

        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Current Avatar Section */}
          <View style={[styles.section, { paddingHorizontal: 16, marginBottom: 32, marginTop: 24 }]}>
            <ThemedText style={[styles.sectionTitle, { color: textColor, fontSize: 20, fontWeight: 'bold', marginBottom: 16 }]}>
              ✨ Current Avatar
            </ThemedText>
            <ThemedView style={[styles.currentAvatarCard, { backgroundColor: cardBackgroundColor, borderColor }]}>
              <View style={styles.currentAvatarInfo}>
                <View style={styles.currentAvatarContainer}>
                  <Avatar 
                    avatar={activeProfile?.avatar_id || 'warrior_male'} 
                    size={80}
                    fallbackEmoji="🧙‍♂️"
                    style={{ backgroundColor: 'transparent' }}
                  />
                </View>
                <View style={styles.currentAvatarDetails}>
                  <ThemedText style={[styles.characterName, { color: textColor }]}>
                    {activeProfile?.display_name || 'Adventurer'}
                  </ThemedText>
                  <ThemedText style={[styles.characterDescription, { color: textColor, opacity: 0.7 }]}>
                    Ready for magical quests and heroic adventures!
                  </ThemedText>
                  <View style={[{ backgroundColor: successColor + '20', borderColor: successColor + '40', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start', borderWidth: 1 }]}>
                    <ThemedText style={{ color: successColor, fontSize: 14, fontWeight: '600' }}>✓ Active Character</ThemedText>
                  </View>
                </View>
              </View>
            </ThemedView>
          </View>

          {/* Avatar Selection Section */}
          <View style={[styles.section, { paddingHorizontal: 16, marginBottom: 32 }]}>
            <ThemedText style={[styles.sectionTitle, { color: textColor, fontSize: 20, fontWeight: 'bold', marginBottom: 16 }]}>
              🎯 Choose Your Avatar
            </ThemedText>
            
            {/* Helpful tip */}
            <View style={[{ backgroundColor: primaryColor + '15', borderColor: primaryColor + '30', borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <ThemedText style={{ color: primaryColor, fontSize: 16, fontWeight: '600' }}>💡 Avatar Guide</ThemedText>
              </View>
              <ThemedText style={{ color: textColor, fontSize: 14, lineHeight: 20, opacity: 0.8 }}>
                Your avatar represents you in the quest world! Complete challenges and level up to unlock new avatars. Locked avatars show what you can earn through your adventures.
              </ThemedText>
            </View>
            
            <View style={[{ backgroundColor: cardBackgroundColor, borderRadius: 16 }]}>
              <View style={styles.avatarPickerContainer}>
                <AvatarPicker
                  selectedAvatar={activeProfile?.avatar_id || 'warrior_male'}
                  onAvatarSelect={handleAvatarSelect}
                  showLockedAvatars={true}
                />
              </View>
            </View>
          </View>

          {/* Achievement Progress */}
          <View style={[styles.section, { paddingHorizontal: 16, marginBottom: 32 }]}>
            <ThemedText style={[styles.sectionTitle, { color: textColor, fontSize: 20, fontWeight: 'bold', marginBottom: 16 }]}>
              🏆 Avatar Collection
            </ThemedText>
            <ThemedView style={[styles.progressCard, { backgroundColor: cardBackgroundColor, borderColor }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <ThemedText style={{ color: textColor, fontSize: 18, fontWeight: 'bold' }}>Collection Progress</ThemedText>
                <View style={[{ backgroundColor: primaryColor + '20', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 }]}>
                  <ThemedText style={{ color: primaryColor, fontSize: 14, fontWeight: '600' }}>Keep Questing!</ThemedText>
                </View>
              </View>
              <ThemedText style={{ color: textColor, fontSize: 16, marginBottom: 16, opacity: 0.7 }}>
                Complete more quests and level up to unlock amazing new avatars for your character!
              </ThemedText>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={[styles.progressIndicator, { backgroundColor: successColor }]} />
                <ThemedText style={{ color: textColor, fontSize: 14, opacity: 0.6 }}>New avatars unlock at special levels</ThemedText>
              </View>
            </ThemedView>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 30,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    flex: 1,
    lineHeight: 36,
    includeFontPadding: false,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  currentAvatarCard: {
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
  },
  currentAvatarInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currentAvatarContainer: {
    marginRight: 20,
  },
  currentAvatarDetails: {
    flex: 1,
  },
  characterName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  characterDescription: {
    fontSize: 16,
    marginBottom: 12,
  },
  avatarPickerContainer: {
    padding: 16,
  },
  progressCard: {
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
  },
  progressIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
});