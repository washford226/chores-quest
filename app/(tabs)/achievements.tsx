import { AchievementList } from '@/components/achievements/AchievementList';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';
import {
    useAchievementProgress,
    useAchievements,
    useAchievementStats,
    useUserAchievements
} from '@/lib/achievements/queries';
import React, { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

export default function AchievementsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'tabIconDefault');
  
  const { 
    data: achievements, 
    isLoading: achievementsLoading, 
    refetch: refetchAchievements 
  } = useAchievements();
  
  const { 
    data: userAchievements, 
    refetch: refetchUserAchievements 
  } = useUserAchievements();
  
  const { 
    data: progress, 
    refetch: refetchProgress 
  } = useAchievementProgress();
  
  const { 
    data: stats, 
    isLoading: statsLoading, 
    refetch: refetchStats 
  } = useAchievementStats();
  
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchAchievements(),
        refetchUserAchievements(),
        refetchProgress(),
        refetchStats()
      ]);
    } finally {
      setRefreshing(false);
    }
  };
  
  const isLoading = achievementsLoading || statsLoading;
  
  return (
    <ThemedView style={{ 
      flex: 1, 
      backgroundColor 
    }}>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={mutedColor}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{
          padding: 20,
          paddingTop: 60,
          paddingBottom: 30
        }}>
          <ThemedText style={{
            fontSize: 32,
            fontWeight: '700',
            color: textColor,
            marginBottom: 8
          }}>
            Achievements
          </ThemedText>
          
          <ThemedText style={{
            fontSize: 16,
            color: mutedColor,
            marginBottom: 20
          }}>
            Track your progress and unlock rewards
          </ThemedText>
          
          {/* Quick Stats */}
          {stats && (
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              backgroundColor: mutedColor + '10',
              borderRadius: 16,
              padding: 16
            }}>
              <View style={{ alignItems: 'center', flex: 1 }}>
                <ThemedText style={{
                  fontSize: 24,
                  fontWeight: '700',
                  color: textColor
                }}>
                  {stats.unlocked_achievements}
                </ThemedText>
                <ThemedText style={{
                  fontSize: 12,
                  color: mutedColor,
                  textAlign: 'center'
                }}>
                  Unlocked
                </ThemedText>
              </View>
              
              <View style={{ 
                width: 1, 
                backgroundColor: mutedColor + '30',
                marginHorizontal: 16 
              }} />
              
              <View style={{ alignItems: 'center', flex: 1 }}>
                <ThemedText style={{
                  fontSize: 24,
                  fontWeight: '700',
                  color: textColor
                }}>
                  {stats.total_points}
                </ThemedText>
                <ThemedText style={{
                  fontSize: 12,
                  color: mutedColor,
                  textAlign: 'center'
                }}>
                  Points
                </ThemedText>
              </View>
              
              <View style={{ 
                width: 1, 
                backgroundColor: mutedColor + '30',
                marginHorizontal: 16 
              }} />
              
              <View style={{ alignItems: 'center', flex: 1 }}>
                <ThemedText style={{
                  fontSize: 24,
                  fontWeight: '700',
                  color: textColor
                }}>
                  {Math.round(stats.completion_percentage)}%
                </ThemedText>
                <ThemedText style={{
                  fontSize: 12,
                  color: mutedColor,
                  textAlign: 'center'
                }}>
                  Complete
                </ThemedText>
              </View>
            </View>
          )}
        </View>
        
        {/* Achievement List */}
        <View style={{ 
          flex: 1,
          paddingHorizontal: 20,
          paddingBottom: 20
        }}>
          <AchievementList
            achievements={achievements || []}
            userAchievements={userAchievements || []}
            progress={progress || []}
          />
        </View>
      </ScrollView>
    </ThemedView>
  );
}