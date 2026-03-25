import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { Achievement, AchievementProgress, UserAchievement } from '@/lib/achievements/types';
import React, { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, TouchableOpacity, View } from 'react-native';
import { AchievementCard } from './AchievementCard';

interface AchievementListProps {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  progress: AchievementProgress[];
  onAchievementPress?: (achievement: Achievement) => void;
  headerComponent?: () => React.ReactElement;
  refreshing?: boolean;
  onRefresh?: () => void;
  refreshControl?: {
    tintColor?: string;
  };
}

export const AchievementList: React.FC<AchievementListProps> = ({
  achievements,
  userAchievements,
  progress,
  onAchievementPress,
  headerComponent,
  refreshing,
  onRefresh,
  refreshControl
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'unlocked' | 'in_progress' | 'locked'>('all');
  
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'tabIconDefault');
  const tintColor = useThemeColor({}, 'tint');
  
  // Create lookup maps for faster access
  const unlockedMap = new Map(userAchievements.map(ua => [ua.achievement_id, ua]));
  const progressMap = new Map(progress.map(p => [p.achievement_id, p]));
  
  // Get categories from achievements
  const categories = ['all', ...new Set(achievements.map(a => a.category))];
  
  // Get achievement data with unlock status and progress
  const getAchievementData = (achievement: Achievement) => {
    const userAchievement = unlockedMap.get(achievement.id);
    const achievementProgress = progressMap.get(achievement.id);
    
    return {
      achievement,
      unlocked: !!userAchievement,
      userAchievement,
      progress: achievementProgress ? {
        current: achievementProgress.current_progress,
        target: achievementProgress.target_progress,
        percentage: (achievementProgress.current_progress / achievementProgress.target_progress) * 100
      } : undefined
    };
  };
  
  // Filter achievements
  const filteredAchievements = achievements
    .filter(achievement => {
      // Category filter
      if (selectedCategory !== 'all' && achievement.category !== selectedCategory) {
        return false;
      }
      
      // Status filter
      const data = getAchievementData(achievement);
      
      switch (selectedFilter) {
        case 'unlocked':
          return data.unlocked;
        case 'in_progress':
          return !data.unlocked && !!data.progress && data.progress.current > 0;
        case 'locked':
          return !data.unlocked && (!data.progress || data.progress.current === 0);
        default:
          return true;
      }
    })
    .sort((a, b) => {
      // Sort: unlocked first, then by rarity, then by points
      const aData = getAchievementData(a);
      const bData = getAchievementData(b);
      
      if (aData.unlocked !== bData.unlocked) {
        return aData.unlocked ? -1 : 1;
      }
      
      const rarityOrder = { legendary: 4, epic: 3, rare: 2, common: 1 };
      const rarityDiff = rarityOrder[b.rarity] - rarityOrder[a.rarity];
      
      if (rarityDiff !== 0) return rarityDiff;
      
      return b.points - a.points;
    });
  
  const getCategoryDisplayName = (category: string) => {
    const categoryNames = {
      all: 'All',
      first_steps: 'First Steps',
      completion: 'Completion',
      experience: 'Experience',
      consistency: 'Consistency',
      social: 'Social',
      special: 'Special',
      mastery: 'Mastery'
    };
    
    return categoryNames[category as keyof typeof categoryNames] || category;
  };
  
  const getFilterDisplayName = (filter: string) => {
    const filterNames = {
      all: 'All',
      unlocked: 'Unlocked',
      in_progress: 'In Progress',
      locked: 'Locked'
    };
    
    return filterNames[filter as keyof typeof filterNames] || filter;
  };
  
  const renderCategoryButton = (category: string) => (
    <TouchableOpacity
      key={category}
      onPress={() => setSelectedCategory(category)}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
        backgroundColor: selectedCategory === category ? tintColor : 'transparent',
        borderWidth: 1,
        borderColor: selectedCategory === category ? tintColor : mutedColor + '40',
        marginRight: 8
      }}
    >
      <ThemedText style={{
        fontSize: 12,
        fontWeight: selectedCategory === category ? '600' : '400',
        color: selectedCategory === category ? 'white' : mutedColor
      }}>
        {getCategoryDisplayName(category)}
      </ThemedText>
    </TouchableOpacity>
  );
  
  const renderFilterButton = (filter: 'all' | 'unlocked' | 'in_progress' | 'locked') => (
    <TouchableOpacity
      key={filter}
      onPress={() => setSelectedFilter(filter)}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: selectedFilter === filter ? tintColor : 'transparent',
        borderWidth: 1,
        borderColor: selectedFilter === filter ? tintColor : mutedColor + '40',
        marginRight: 6
      }}
    >
      <ThemedText style={{
        fontSize: 10,
        fontWeight: selectedFilter === filter ? '600' : '400',
        color: selectedFilter === filter ? 'white' : mutedColor
      }}>
        {getFilterDisplayName(filter)}
      </ThemedText>
    </TouchableOpacity>
  );
  
  const renderAchievementItem = ({ item: achievement }: { item: Achievement }) => {
    const data = getAchievementData(achievement);
    
    return (
      <View style={{ marginBottom: 12 }}>
        <AchievementCard
          achievement={achievement}
          unlocked={data.unlocked}
          progress={data.progress}
          onPress={() => onAchievementPress?.(achievement)}
          size="medium"
        />
      </View>
    );
  };
  
  // Calculate stats for header
  const stats = {
    total: achievements.length,
    unlocked: userAchievements.length,
    inProgress: progress.filter(p => p.current_progress > 0 && !p.completed).length,
    totalPoints: userAchievements.reduce((sum, ua) => {
      const achievement = achievements.find(a => a.id === ua.achievement_id);
      return sum + (achievement?.points || 0);
    }, 0)
  };
  
  // Create the header component that includes all non-list content
  const renderListHeader = () => (
    <View>
      {/* External header component (from parent) */}
      {headerComponent && headerComponent()}
      
      {/* Stats Header */}
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: mutedColor + '20'
      }}>
        <View style={{ alignItems: 'center' }}>
          <ThemedText style={{ fontSize: 20, fontWeight: '700', color: textColor }}>
            {stats.unlocked}
          </ThemedText>
          <ThemedText style={{ fontSize: 12, color: mutedColor }}>
            Unlocked
          </ThemedText>
        </View>
        
        <View style={{ alignItems: 'center' }}>
          <ThemedText style={{ fontSize: 20, fontWeight: '700', color: textColor }}>
            {stats.totalPoints}
          </ThemedText>
          <ThemedText style={{ fontSize: 12, color: mutedColor }}>
            Points
          </ThemedText>
        </View>
        
        <View style={{ alignItems: 'center' }}>
          <ThemedText style={{ fontSize: 20, fontWeight: '700', color: textColor }}>
            {Math.round((stats.unlocked / stats.total) * 100)}%
          </ThemedText>
          <ThemedText style={{ fontSize: 12, color: mutedColor }}>
            Complete
          </ThemedText>
        </View>
        
        <View style={{ alignItems: 'center' }}>
          <ThemedText style={{ fontSize: 20, fontWeight: '700', color: textColor }}>
            {stats.inProgress}
          </ThemedText>
          <ThemedText style={{ fontSize: 12, color: mutedColor }}>
            In Progress
          </ThemedText>
        </View>
      </View>
      
      {/* Category Filter */}
      <View style={{ paddingVertical: 12, paddingHorizontal: 16 }}>
        <ThemedText style={{
          fontSize: 14,
          fontWeight: '600',
          color: textColor,
          marginBottom: 8
        }}>
          Categories
        </ThemedText>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
        >
          {categories.map(renderCategoryButton)}
        </ScrollView>
      </View>
      
      {/* Status Filter */}
      <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
        <ThemedText style={{
          fontSize: 14,
          fontWeight: '600',
          color: textColor,
          marginBottom: 8
        }}>
          Status
        </ThemedText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {(['all', 'unlocked', 'in_progress', 'locked'] as const).map(renderFilterButton)}
        </View>
      </View>
    </View>
  );

  return (
    <ThemedView style={{ flex: 1 }}>
      <FlatList
        data={filteredAchievements}
        renderItem={renderAchievementItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderListHeader}
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing || false}
              onRefresh={onRefresh}
              tintColor={refreshControl?.tintColor}
            />
          ) : undefined
        }
        ListEmptyComponent={() => (
          <View style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 40,
            paddingHorizontal: 16
          }}>
            <ThemedText style={{
              fontSize: 16,
              color: mutedColor,
              textAlign: 'center'
            }}>
              No achievements found{'\n'}for the selected filters
            </ThemedText>
          </View>
        )}
      />
    </ThemedView>
  );
};