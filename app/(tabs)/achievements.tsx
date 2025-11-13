import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useQuery } from '@tanstack/react-query';
import { AchievementInitializer } from '../../components/achievements/AchievementInitializer';
import {
    getAvailableAchievements,
    useAchievementStats,
    useUserAchievements
} from '../../lib/achievements/queries';
import { Achievement, UserAchievement } from '../../lib/achievements/types';
import { useUserStore } from '../../lib/store';

// Extended type for user achievements with joined achievement data
interface UserAchievementWithDetails extends UserAchievement {
  achievements: Achievement;
}

const screenWidth = Dimensions.get('window').width;

interface AchievementCardProps {
  achievement: Achievement;
  userAchievement?: UserAchievement;
  isLocked?: boolean;
  onPress?: () => void;
  styles: any; // Add styles as prop
}

const AchievementCard: React.FC<AchievementCardProps> = ({ 
  achievement, 
  userAchievement, 
  isLocked = false,
  onPress,
  styles // Receive styles as prop
}) => {
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const backgroundCard = useThemeColor('backgroundCard');
  const borderColor = useThemeColor('border');

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return '#FFD700';
      case 'epic': return '#9B59B6';
      case 'rare': return '#3498DB';
      default: return '#95A5A6';
    }
  };

  const getRarityGradient = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return ['#FFD700', '#FFA500'];
      case 'epic': return ['#9B59B6', '#8E44AD'];
      case 'rare': return ['#3498DB', '#2980B9'];
      default: return ['#95A5A6', '#7F8C8D'];
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.achievementCard,
        { 
          backgroundColor: backgroundCard,
          borderColor: isLocked ? borderColor : getRarityColor(achievement.rarity),
          borderWidth: isLocked ? 1 : 2,
          opacity: isLocked ? 0.6 : 1
        }
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
      {/* Rarity indicator */}
      {!isLocked && (
        <View 
          style={[
            styles.rarityBadge, 
            { backgroundColor: getRarityColor(achievement.rarity) }
          ]}
        >
          <ThemedText style={[styles.rarityText, { color: 'white' }]}>
            {achievement.rarity.toUpperCase()}
          </ThemedText>
        </View>
      )}

      {/* Icon */}
      <View style={styles.iconContainer}>
        <ThemedText style={styles.achievementIcon}>
          {isLocked ? '🔒' : achievement.icon}
        </ThemedText>
      </View>

      {/* Content */}
      <View style={styles.achievementContent}>
        <ThemedText 
          style={[styles.achievementTitle, { color: textColor }]}
          numberOfLines={2}
        >
          {isLocked ? '???' : achievement.title}
        </ThemedText>
        
        <ThemedText 
          style={[styles.achievementDesc, { color: textSecondary }]}
          numberOfLines={3}
        >
          {isLocked ? 'Complete more quests to unlock this achievement!' : achievement.description}
        </ThemedText>

        {/* Points */}
        <View style={styles.pointsContainer}>
          <Ionicons name="star" size={14} color="#FFD700" />
          <ThemedText style={[styles.pointsText, { color: textSecondary }]}>
            {achievement.points} pts
          </ThemedText>
        </View>

        {/* Unlock date */}
        {userAchievement && (
          <ThemedText style={[styles.unlockDate, { color: textSecondary }]}>
            Unlocked {new Date(userAchievement.unlocked_at).toLocaleDateString()}
          </ThemedText>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default function AchievementsScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const successColor = useThemeColor('success');
  const xpGoldColor = useThemeColor('xpGold');

  // Fetch user's achievements
  const { data: userAchievementsData = [], isLoading: achievementsLoading } = useUserAchievements(activeProfile?.id);
  const userAchievements = userAchievementsData as UserAchievementWithDetails[];
  
  // Fetch achievement stats
  const { data: stats, isLoading: statsLoading } = useAchievementStats(activeProfile?.id);
  
  // Fetch available (locked) achievements
  const { data: availableAchievements = [], isLoading: availableLoading } = useQuery({
    queryKey: ['available-achievements', activeProfile?.id, currentHouseholdId],
    queryFn: async () => {
      if (!activeProfile?.id) return [];
      return await getAvailableAchievements(activeProfile.id, currentHouseholdId);
    },
    enabled: !!activeProfile?.id,
    staleTime: 2 * 60 * 1000,
  });

  // Filter out hidden achievements from available ones
  const visibleLockedAchievements = availableAchievements.filter(achievement => !achievement.hidden);

  // Get categories
  const categories = useMemo(() => {
    const allAchievements = [
      ...userAchievements.map(ua => ua.achievements),
      ...visibleLockedAchievements
    ].filter(Boolean);
    
    const categorySet = new Set(allAchievements.map(a => a?.category).filter(Boolean));
    return ['all', ...Array.from(categorySet)];
  }, [userAchievements, visibleLockedAchievements]);

  // Filter achievements by category
  const filteredUnlocked = useMemo(() => {
    if (selectedCategory === 'all') return userAchievements;
    return userAchievements.filter(ua => ua.achievements?.category === selectedCategory);
  }, [userAchievements, selectedCategory]);

  const filteredLocked = useMemo(() => {
    if (selectedCategory === 'all') return visibleLockedAchievements;
    return visibleLockedAchievements.filter(a => a.category === selectedCategory);
  }, [visibleLockedAchievements, selectedCategory]);

  const getCategoryDisplayName = (category: string) => {
    switch (category) {
      case 'all': return 'All';
      case 'first_steps': return 'First Steps';
      case 'completion': return 'Completion';
      case 'experience': return 'Experience';
      case 'consistency': return 'Consistency';
      case 'social': return 'Social';
      case 'special': return 'Special';
      case 'mastery': return 'Mastery';
      default: return category.charAt(0).toUpperCase() + category.slice(1);
    }
  };

  const getCategoryEmoji = (category: string) => {
    switch (category) {
      case 'all': return '🏆';
      case 'first_steps': return '👶';
      case 'completion': return '✅';
      case 'experience': return '⭐';
      case 'consistency': return '🔥';
      case 'social': return '👥';
      case 'special': return '🎉';
      case 'mastery': return '🎯';
      default: return '🏅';
    }
  };

  // Create dynamic styles
  const styles = createStyles({
    primaryColor,
    backgroundColor,
    backgroundCard,
    textColor,
    textSecondary,
    successColor,
    xpGoldColor,
  });

  if (achievementsLoading || statsLoading || availableLoading) {
    return (
      <ThemedBackground overlay={true} overlayOpacity={0.1}>
        <SafeAreaView style={styles.container}>
          <View style={styles.loadingContainer}>
            <ThemedText style={styles.loadingText}>Loading achievements...</ThemedText>
          </View>
        </SafeAreaView>
      </ThemedBackground>
    );
  }

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={styles.container}>
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>Achievement Hall</ThemedText>
            <ThemedText type="secondary" style={styles.subtitle}>
              {activeProfile?.display_name || 'Adventurer'}'s Trophy Collection
            </ThemedText>
          </View>

          {/* Achievement System Initializer (Admin Only) */}
          <View style={{ paddingHorizontal: 16 }}>
            <AchievementInitializer />
          </View>

          {/* Stats Overview */}
          <ThemedView style={styles.statsCard} themeColor="backgroundCard">
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <ThemedText style={styles.statNumber}>{stats?.unlocked_achievements || 0}</ThemedText>
                <ThemedText style={styles.statLabel}>Unlocked</ThemedText>
              </View>
              <View style={styles.statItem}>
                <ThemedText style={styles.statNumber}>{stats?.completion_percentage || 0}%</ThemedText>
                <ThemedText style={styles.statLabel}>Complete</ThemedText>
              </View>
              <View style={styles.statItem}>
                <ThemedText style={[styles.statNumber, { color: xpGoldColor }]}>{stats?.total_points || 0}</ThemedText>
                <ThemedText style={styles.statLabel}>Points</ThemedText>
              </View>
            </View>
          </ThemedView>

          {/* Category Filter */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.categoryFilter}
            contentContainerStyle={{ paddingHorizontal: 16 }}
          >
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  selectedCategory === category && styles.categoryButtonActive
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <ThemedText style={styles.categoryEmoji}>
                  {getCategoryEmoji(category)}
                </ThemedText>
                <ThemedText 
                  style={[
                    styles.categoryText,
                    selectedCategory === category && styles.categoryTextActive
                  ]}
                >
                  {getCategoryDisplayName(category)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Unlocked Achievements */}
          {filteredUnlocked.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
                  🏆 Unlocked ({filteredUnlocked.length})
                </ThemedText>
              </View>
              <View style={styles.achievementsGrid}>
                {filteredUnlocked.map((userAchievement) => (
                  <AchievementCard
                    key={userAchievement.id}
                    achievement={userAchievement.achievements}
                    userAchievement={userAchievement}
                    isLocked={false}
                    styles={styles}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Locked Achievements */}
          {filteredLocked.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
                  🔒 Locked ({filteredLocked.length})
                </ThemedText>
                <ThemedText type="muted" style={styles.sectionSubtitle}>
                  Complete more quests to unlock these!
                </ThemedText>
              </View>
              <View style={styles.achievementsGrid}>
                {filteredLocked.map((achievement) => (
                  <AchievementCard
                    key={achievement.id}
                    achievement={achievement}
                    isLocked={true}
                    styles={styles}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Empty State */}
          {filteredUnlocked.length === 0 && filteredLocked.length === 0 && (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyEmoji}>🎯</ThemedText>
              <ThemedText type="default" style={styles.emptyTitle}>No Achievements Yet</ThemedText>
              <ThemedText type="secondary" style={styles.emptyDesc}>
                Complete some chores to start unlocking achievements!
              </ThemedText>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

// Dynamic styles
const createStyles = (colors: {
  primaryColor: string;
  backgroundColor: string;
  backgroundCard: string;
  textColor: string;
  textSecondary: string;
  successColor: string;
  xpGoldColor: string;
}) => StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textColor,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  statsCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    margin: 16,
    padding: 20,
    shadowColor: colors.textColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.successColor,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  categoryFilter: {
    marginVertical: 16,
  },
  categoryButton: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.textSecondary + '20',
  },
  categoryButtonActive: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  categoryEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  categoryText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  section: {
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  achievementCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    width: (screenWidth - 48) / 2,
    position: 'relative',
    shadowColor: colors.textColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  rarityBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  rarityText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  achievementIcon: {
    fontSize: 32,
  },
  achievementContent: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  achievementDesc: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  pointsText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  unlockDate: {
    fontSize: 10,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});