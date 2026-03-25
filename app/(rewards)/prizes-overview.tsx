import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Animated, ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useHouseholdPrizeProgressSummary } from '../../lib/queries';
import { useUserStore } from '../../lib/store';

export default function PrizesOverviewScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState<'active' | 'completed'>('active');
  
  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const borderColor = useThemeColor('border');
  const successColor = useThemeColor('success');
  const warningColor = useThemeColor('warning');

  // Hooks
  const { data: prizeSummary = [], isLoading } = useHouseholdPrizeProgressSummary(currentHouseholdId || '');

  const activePrizes = prizeSummary.filter(item => !item.prize.is_completed);
  const completedPrizes = prizeSummary.filter(item => item.prize.is_completed);

  const formatPrizeType = (prize: any) => {
    if (prize.prize_type === 'points') {
      return `${prize.points_required} points`;
    } else {
      if (prize.completion_period === 'custom') {
        return `${prize.completion_custom_days} days`;
      }
      return `${prize.completion_period}ly`;
    }
  };

  const renderProgressBar = (current: number, required: number, color: string = primaryColor) => (
    <View style={{
      height: 8,
      backgroundColor: '#e0e0e0',
      borderRadius: 4,
      overflow: 'hidden',
      marginTop: 8
    }}>
      <Animated.View style={{
        height: '100%',
        backgroundColor: color,
        width: `${Math.min(100, (current / required) * 100)}%`,
        borderRadius: 4
      }} />
    </View>
  );

  const renderIndividualPrize = (item: any) => (
    <ThemedView key={item.prize.id} style={{
      backgroundColor: backgroundCard,
      borderColor: borderColor,
      borderWidth: 1,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16
    }}>
      {/* Prize Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <ThemedText style={{ fontSize: 18, fontWeight: 'bold', color: textColor }}>
            {item.prize.title}
          </ThemedText>
          {item.prize.description && (
            <ThemedText style={{ fontSize: 14, color: textSecondary, marginTop: 2 }}>
              {item.prize.description}
            </ThemedText>
          )}
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <View style={{ backgroundColor: primaryColor, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginRight: 8 }}>
              <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                👤 Individual • {formatPrizeType(item.prize)}
              </ThemedText>
            </View>
            {item.prize.prize_value && (
              <View style={{ backgroundColor: successColor, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                  ${item.prize.prize_value}
                </ThemedText>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Individual Progress */}
      <View style={{ marginTop: 12 }}>
        <ThemedText style={{ fontSize: 14, fontWeight: 'bold', color: textColor, marginBottom: 8 }}>
          Progress by Family Member:
        </ThemedText>
        
        {item.individual_progress.map((progress: any, index: number) => (
          <View key={progress.profile.id} style={{ 
            marginBottom: 12,
            padding: 12,
            backgroundColor: backgroundColor,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: borderColor
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ThemedText style={{ fontSize: 24, marginRight: 8 }}>
                  {progress.profile.avatar_id === 'warrior_male' ? '🧑‍⚔️' : 
                   progress.profile.avatar_id === 'warrior_female' ? '👩‍⚔️' : '👤'}
                </ThemedText>
                <View>
                  <ThemedText style={{ fontSize: 16, fontWeight: 'bold', color: textColor }}>
                    {progress.profile.display_name}
                  </ThemedText>
                  <ThemedText style={{ fontSize: 12, color: textSecondary, textTransform: 'capitalize' }}>
                    {progress.profile.profile_type}
                  </ThemedText>
                </View>
              </View>
              
              <View style={{ alignItems: 'flex-end' }}>
                <ThemedText style={{ fontSize: 14, fontWeight: 'bold', color: textColor }}>
                  {progress.points_accumulated}/{item.prize.points_required}
                </ThemedText>
                <ThemedText style={{ fontSize: 12, color: textSecondary }}>
                  {Math.round(progress.progress_percentage)}% complete
                </ThemedText>
              </View>
            </View>
            
            {item.prize.prize_type === 'points' && (
              renderProgressBar(
                progress.points_accumulated, 
                item.prize.points_required,
                progress.is_completed ? successColor : (progress.progress_percentage > 75 ? warningColor : primaryColor)
              )
            )}
            
            {progress.is_completed && (
              <View style={{ backgroundColor: successColor, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginTop: 8, alignSelf: 'flex-start' }}>
                <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                  ✅ Completed!
                </ThemedText>
              </View>
            )}
          </View>
        ))}
      </View>
    </ThemedView>
  );

  const renderGroupPrize = (item: any) => (
    <ThemedView key={item.prize.id} style={{
      backgroundColor: backgroundCard,
      borderColor: borderColor,
      borderWidth: 1,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16
    }}>
      {/* Prize Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <ThemedText style={{ fontSize: 18, fontWeight: 'bold', color: textColor }}>
            {item.prize.title}
          </ThemedText>
          {item.prize.description && (
            <ThemedText style={{ fontSize: 14, color: textSecondary, marginTop: 2 }}>
              {item.prize.description}
            </ThemedText>
          )}
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <View style={{ backgroundColor: '#8b5cf6', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginRight: 8 }}>
              <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                👥 Group • {formatPrizeType(item.prize)}
              </ThemedText>
            </View>
            {item.prize.prize_value && (
              <View style={{ backgroundColor: successColor, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                  ${item.prize.prize_value}
                </ThemedText>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Group Progress */}
      <View style={{ 
        marginTop: 12,
        padding: 16,
        backgroundColor: backgroundColor,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: borderColor
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <ThemedText style={{ fontSize: 16, fontWeight: 'bold', color: textColor }}>
            🏆 Family Progress
          </ThemedText>
          <View style={{ alignItems: 'flex-end' }}>
            <ThemedText style={{ fontSize: 16, fontWeight: 'bold', color: textColor }}>
              {item.group_progress.points_accumulated}/{item.prize.points_required}
            </ThemedText>
            <ThemedText style={{ fontSize: 12, color: textSecondary }}>
              {Math.round(item.group_progress.progress_percentage)}% complete
            </ThemedText>
          </View>
        </View>
        
        {item.prize.prize_type === 'points' && (
          renderProgressBar(
            item.group_progress.points_accumulated, 
            item.prize.points_required,
            item.group_progress.is_completed ? successColor : (item.group_progress.progress_percentage > 75 ? warningColor : '#8b5cf6')
          )
        )}
        
        {item.group_progress.is_completed && (
          <View style={{ backgroundColor: successColor, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginTop: 8, alignSelf: 'flex-start' }}>
            <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
              ✅ Completed!
            </ThemedText>
          </View>
        )}
      </View>
    </ThemedView>
  );

  const renderPrizeItem = (item: any) => {
    if (item.type === 'individual') {
      return renderIndividualPrize(item);
    } else {
      return renderGroupPrize(item);
    }
  };

  return (
    <ThemedBackground>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ScrollView className="flex-1">
          {/* Header */}
          <View className="px-4 pt-6 pb-4">
            <View className="flex-row items-center justify-between mb-4">
              <TouchableOpacity
                onPress={() => router.back()}
                className="p-2 rounded-xl"
                style={{ backgroundColor: backgroundCard }}
              >
                <ThemedText className="text-2xl">←</ThemedText>
              </TouchableOpacity>
              <ThemedText className="text-2xl font-bold">🏆 Prize Progress</ThemedText>
              <TouchableOpacity
                onPress={() => router.push('/rewards/manage-prizes' as any)}
                className="p-2 rounded-xl"
                style={{ backgroundColor: primaryColor }}
              >
                <ThemedText style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>⚙️</ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* Tab Navigation */}
          <View className="px-4 mb-6">
            <View className="flex-row bg-card rounded-2xl p-1 border" style={{ backgroundColor: backgroundCard, borderColor: borderColor }}>
              <TouchableOpacity
                onPress={() => setSelectedTab('active')}
                className="flex-1 py-3 px-4 rounded-xl"
                style={{
                  backgroundColor: selectedTab === 'active' ? primaryColor : 'transparent'
                }}
              >
                <ThemedText className="text-center font-semibold" style={{
                  color: selectedTab === 'active' ? 'white' : textColor
                }}>
                  Active ({activePrizes.length})
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSelectedTab('completed')}
                className="flex-1 py-3 px-4 rounded-xl"
                style={{
                  backgroundColor: selectedTab === 'completed' ? primaryColor : 'transparent'
                }}
              >
                <ThemedText className="text-center font-semibold" style={{
                  color: selectedTab === 'completed' ? 'white' : textColor
                }}>
                  Completed ({completedPrizes.length})
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* Content */}
          <View className="px-4">
            {isLoading ? (
              <ThemedView className="p-6 rounded-2xl shadow-md">
                <ThemedText className="text-center text-secondary">Loading prize progress...</ThemedText>
              </ThemedView>
            ) : (selectedTab === 'active' ? activePrizes : completedPrizes).length === 0 ? (
              <ThemedView className="p-6 rounded-2xl shadow-md">
                <ThemedText className="text-center text-secondary">
                  {selectedTab === 'active' ? 'No active prizes' : 'No completed prizes'}
                </ThemedText>
                {selectedTab === 'active' && (
                  <ThemedText className="text-center text-muted text-sm mt-2">
                    Create some prizes to motivate your family!
                  </ThemedText>
                )}
              </ThemedView>
            ) : (
              (selectedTab === 'active' ? activePrizes : completedPrizes).map(renderPrizeItem)
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}