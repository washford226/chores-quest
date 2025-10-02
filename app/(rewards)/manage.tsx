import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useCreateReward, useHouseholdRewards } from '../../lib/queries';
import { useUserStore } from '../../lib/store';

export default function ManageRewardsScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const router = useRouter();
  
  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const borderColor = useThemeColor('border');
  const successColor = useThemeColor('success');
  const errorColor = useThemeColor('error');

  // State for creating new reward
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newReward, setNewReward] = useState({
    title: '',
    description: '',
    reward_type: 'points' as 'points' | 'completion',
    points_required: '',
    completion_period: 'week' as 'week' | 'month' | 'custom',
    completion_custom_days: '',
    target_scope: 'individual' as 'individual' | 'group',
    reward_category: 'privilege' as 'privilege' | 'monetary' | 'activity' | 'item' | 'other',
    reward_value: '',
    max_redemptions_per_period: '',
    cooldown_days: '0',
    min_age: '',
    max_age: '',
  });

  // Hooks
  const { data: rewards = [], isLoading } = useHouseholdRewards(currentHouseholdId);
  const createRewardMutation = useCreateReward(currentHouseholdId);

  const handleCreateReward = async () => {
    if (!currentHouseholdId || !activeProfile?.id) {
      Alert.alert('Error', 'No active household or profile');
      return;
    }

    if (!newReward.title.trim()) {
      Alert.alert('Error', 'Please enter a reward title');
      return;
    }

    if (newReward.reward_type === 'points' && (!newReward.points_required || parseInt(newReward.points_required) <= 0)) {
      Alert.alert('Error', 'Please enter a valid number of points required');
      return;
    }

    if (newReward.reward_type === 'completion' && newReward.completion_period === 'custom' && (!newReward.completion_custom_days || parseInt(newReward.completion_custom_days) <= 0)) {
      Alert.alert('Error', 'Please enter valid custom completion days');
      return;
    }

    try {
      const rewardData = {
        household_id: currentHouseholdId,
        title: newReward.title.trim(),
        description: newReward.description.trim() || undefined,
        reward_type: newReward.reward_type,
        points_required: newReward.reward_type === 'points' ? parseInt(newReward.points_required) : undefined,
        completion_period: newReward.reward_type === 'completion' ? newReward.completion_period : undefined,
        completion_custom_days: newReward.reward_type === 'completion' && newReward.completion_period === 'custom' 
          ? parseInt(newReward.completion_custom_days) : undefined,
        target_scope: newReward.target_scope,
        reward_category: newReward.reward_category,
        reward_value: newReward.reward_value ? parseFloat(newReward.reward_value) : undefined,
        max_redemptions_per_period: newReward.max_redemptions_per_period ? parseInt(newReward.max_redemptions_per_period) : undefined,
        cooldown_days: parseInt(newReward.cooldown_days) || 0,
        min_age: newReward.min_age ? parseInt(newReward.min_age) : undefined,
        max_age: newReward.max_age ? parseInt(newReward.max_age) : undefined,
        active: true,
        created_by: activeProfile.id,
      };

      await createRewardMutation.mutateAsync(rewardData);
      
      // Reset form
      setNewReward({
        title: '',
        description: '',
        reward_type: 'points',
        points_required: '',
        completion_period: 'week',
        completion_custom_days: '',
        target_scope: 'individual',
        reward_category: 'privilege',
        reward_value: '',
        max_redemptions_per_period: '',
        cooldown_days: '0',
        min_age: '',
        max_age: '',
      });
      setShowCreateForm(false);
      
      Alert.alert('Success', 'Reward created successfully!');
    } catch (error) {
      console.error('Error creating reward:', error);
      Alert.alert('Error', 'Failed to create reward. Please try again.');
    }
  };

  const formatRewardType = (reward: any) => {
    if (reward.reward_type === 'points') {
      return `${reward.points_required} points`;
    } else {
      if (reward.completion_period === 'custom') {
        return `Complete all chores for ${reward.completion_custom_days} days`;
      }
      return `Complete all chores for the ${reward.completion_period}`;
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
                className="p-2 rounded-xl bg-card"
              >
                <ThemedText className="text-2xl">←</ThemedText>
              </TouchableOpacity>
              <ThemedText className="text-2xl font-bold">🎁 Manage Rewards</ThemedText>
              <View className="w-10" />
            </View>
          </View>

          {/* Create New Reward Button */}
          <View className="px-4 mb-6">
            <TouchableOpacity
              onPress={() => setShowCreateForm(!showCreateForm)}
              style={{
                backgroundColor: showCreateForm ? '#ef4444' : primaryColor,
                padding: 16,
                borderRadius: 12,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3
              }}
            >
              <ThemedText style={{ color: 'white', textAlign: 'center', fontSize: 18, fontWeight: 'bold' }}>
                {showCreateForm ? '❌ Cancel' : '+ Create New Reward'}
              </ThemedText>
            </TouchableOpacity>
          </View>

          {/* Create Reward Form */}
          {showCreateForm && (
            <ThemedView className="mx-4 mb-6 p-4 rounded-2xl shadow-md">
              <ThemedText className="text-lg font-bold mb-4">Create New Reward</ThemedText>
              
              {/* Title */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Title *</ThemedText>
                <TextInput
                  value={newReward.title}
                  onChangeText={(text) => setNewReward(prev => ({ ...prev, title: text }))}
                  placeholder="Enter reward title"
                  className="border border-border rounded-xl p-3 text-base"
                  style={{ color: textColor, borderColor: borderColor }}
                  placeholderTextColor={textSecondary}
                />
              </View>

              {/* Description */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Description</ThemedText>
                <TextInput
                  value={newReward.description}
                  onChangeText={(text) => setNewReward(prev => ({ ...prev, description: text }))}
                  placeholder="Enter reward description"
                  multiline
                  numberOfLines={3}
                  className="border border-border rounded-xl p-3 text-base"
                  style={{ color: textColor, borderColor: borderColor, textAlignVertical: 'top' }}
                  placeholderTextColor={textSecondary}
                />
              </View>

              {/* Reward Type */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Reward Type *</ThemedText>
                <View className="flex-row space-x-2">
                  <TouchableOpacity
                    onPress={() => setNewReward(prev => ({ ...prev, reward_type: 'points' }))}
                    style={{ 
                      backgroundColor: newReward.reward_type === 'points' ? primaryColor : backgroundCard,
                      borderColor: newReward.reward_type === 'points' ? primaryColor : borderColor,
                      borderWidth: 2
                    }}
                    className={`flex-1 p-3 rounded-xl`}
                  >
                    <ThemedText style={{
                      color: newReward.reward_type === 'points' ? 'white' : textColor
                    }} className="text-center font-semibold">
                      💰 Points
                    </ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setNewReward(prev => ({ ...prev, reward_type: 'completion' }))}
                    style={{ 
                      backgroundColor: newReward.reward_type === 'completion' ? primaryColor : backgroundCard,
                      borderColor: newReward.reward_type === 'completion' ? primaryColor : borderColor,
                      borderWidth: 2
                    }}
                    className={`flex-1 p-3 rounded-xl`}
                  >
                    <ThemedText style={{
                      color: newReward.reward_type === 'completion' ? 'white' : textColor
                    }} className="text-center font-semibold">
                      ✅ Completion
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Points Required (only for points type) */}
              {newReward.reward_type === 'points' && (
                <View className="mb-4">
                  <ThemedText className="text-sm font-semibold mb-2">Points Required *</ThemedText>
                  <TextInput
                    value={newReward.points_required}
                    onChangeText={(text) => setNewReward(prev => ({ ...prev, points_required: text }))}
                    placeholder="Enter points required"
                    keyboardType="numeric"
                    className="border border-border rounded-xl p-3 text-base"
                    style={{ color: textColor, borderColor: borderColor }}
                    placeholderTextColor={textSecondary}
                  />
                </View>
              )}

              {/* Completion Period (only for completion type) */}
              {newReward.reward_type === 'completion' && (
                <View className="mb-4">
                  <ThemedText className="text-sm font-semibold mb-2">Completion Period *</ThemedText>
                  <View className="flex-row space-x-2">
                    {['week', 'month', 'custom'].map((period) => (
                      <TouchableOpacity
                        key={period}
                        onPress={() => setNewReward(prev => ({ ...prev, completion_period: period as any }))}
                        style={{ 
                          backgroundColor: newReward.completion_period === period ? primaryColor : backgroundCard,
                          borderColor: newReward.completion_period === period ? primaryColor : borderColor,
                          borderWidth: 2
                        }}
                        className={`flex-1 p-3 rounded-xl`}
                      >
                        <ThemedText style={{
                          color: newReward.completion_period === period ? 'white' : textColor
                        }} className="text-center font-semibold capitalize">
                          {period}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </View>
                  
                  {newReward.completion_period === 'custom' && (
                    <View className="mt-2">
                      <TextInput
                        value={newReward.completion_custom_days}
                        onChangeText={(text) => setNewReward(prev => ({ ...prev, completion_custom_days: text }))}
                        placeholder="Enter number of days"
                        keyboardType="numeric"
                        className="border border-border rounded-xl p-3 text-base"
                        style={{ color: textColor, borderColor: borderColor }}
                        placeholderTextColor={textSecondary}
                      />
                    </View>
                  )}
                </View>
              )}

              {/* Target Scope */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Target Scope *</ThemedText>
                <View className="flex-row space-x-2">
                  <TouchableOpacity
                    onPress={() => setNewReward(prev => ({ ...prev, target_scope: 'individual' }))}
                    style={{ 
                      backgroundColor: newReward.target_scope === 'individual' ? primaryColor : backgroundCard,
                      borderColor: newReward.target_scope === 'individual' ? primaryColor : borderColor,
                      borderWidth: 2
                    }}
                    className={`flex-1 p-3 rounded-xl`}
                  >
                    <ThemedText style={{
                      color: newReward.target_scope === 'individual' ? 'white' : textColor
                    }} className="text-center font-semibold">
                      👤 Individual
                    </ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setNewReward(prev => ({ ...prev, target_scope: 'group' }))}
                    style={{ 
                      backgroundColor: newReward.target_scope === 'group' ? primaryColor : backgroundCard,
                      borderColor: newReward.target_scope === 'group' ? primaryColor : borderColor,
                      borderWidth: 2
                    }}
                    className={`flex-1 p-3 rounded-xl`}
                  >
                    <ThemedText style={{
                      color: newReward.target_scope === 'group' ? 'white' : textColor
                    }} className="text-center font-semibold">
                      👥 Group
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Category */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Category</ThemedText>
                <View className="flex-row flex-wrap">
                  {['privilege', 'monetary', 'activity', 'item', 'other'].map((category) => (
                    <TouchableOpacity
                      key={category}
                      onPress={() => setNewReward(prev => ({ ...prev, reward_category: category as any }))}
                      style={{ 
                        backgroundColor: newReward.reward_category === category ? primaryColor : backgroundCard,
                        borderColor: newReward.reward_category === category ? primaryColor : borderColor,
                        borderWidth: 2
                      }}
                      className="m-1 px-3 py-2 rounded-xl"
                    >
                      <ThemedText style={{
                        color: newReward.reward_category === category ? 'white' : textColor
                      }} className="text-center font-semibold capitalize">
                        {category}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Create Button */}
              <TouchableOpacity
                onPress={handleCreateReward}
                disabled={createRewardMutation.isPending}
                style={{
                  backgroundColor: createRewardMutation.isPending ? '#6b7280' : '#10b981',
                  padding: 16,
                  borderRadius: 12,
                  opacity: createRewardMutation.isPending ? 0.7 : 1
                }}
              >
                <ThemedText style={{ color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: 18 }}>
                  {createRewardMutation.isPending ? 'Creating...' : '🎁 Create Reward'}
                </ThemedText>
              </TouchableOpacity>
            </ThemedView>
          )}

          {/* Existing Rewards List */}
          <View className="px-4">
            <ThemedText className="text-xl font-bold mb-4">Existing Rewards</ThemedText>
            
            {isLoading ? (
              <ThemedView className="p-6 rounded-2xl shadow-md">
                <ThemedText className="text-center text-secondary">Loading rewards...</ThemedText>
              </ThemedView>
            ) : rewards.length === 0 ? (
              <ThemedView className="p-6 rounded-2xl shadow-md">
                <ThemedText className="text-center text-secondary">No rewards created yet</ThemedText>
                <ThemedText className="text-center text-muted text-sm mt-2">
                  Create your first reward to motivate your kids!
                </ThemedText>
              </ThemedView>
            ) : (
              rewards.map((reward) => (
                <ThemedView key={reward.id} className="mb-4 p-4 rounded-2xl shadow-md">
                  <View className="flex-row justify-between items-start mb-2">
                    <View className="flex-1">
                      <ThemedText className="text-lg font-bold">{reward.title}</ThemedText>
                      {reward.description && (
                        <ThemedText className="text-secondary text-sm mt-1">{reward.description}</ThemedText>
                      )}
                    </View>
                    <View className={`px-3 py-1 rounded-full ${reward.active ? 'bg-success' : 'bg-muted'}`}>
                      <ThemedText className="text-white text-xs font-semibold">
                        {reward.active ? 'Active' : 'Inactive'}
                      </ThemedText>
                    </View>
                  </View>
                  
                  <View className="flex-row flex-wrap gap-2 mt-2">
                    <View className="bg-primary px-2 py-1 rounded-full">
                      <ThemedText className="text-white text-xs font-semibold">
                        {formatRewardType(reward)}
                      </ThemedText>
                    </View>
                    <View className="bg-secondary px-2 py-1 rounded-full">
                      <ThemedText className="text-white text-xs font-semibold capitalize">
                        {reward.target_scope === 'individual' ? '👤 Individual' : '👥 Group'}
                      </ThemedText>
                    </View>
                    <View className="bg-card px-2 py-1 rounded-full border" style={{ borderColor: borderColor }}>
                      <ThemedText className="text-xs font-semibold capitalize">
                        {reward.reward_category}
                      </ThemedText>
                    </View>
                  </View>
                  
                  {reward.reward_value && (
                    <ThemedText className="text-success font-semibold mt-2">
                      Value: ${reward.reward_value}
                    </ThemedText>
                  )}
                </ThemedView>
              ))
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}