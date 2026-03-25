import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useCreatePrize, useHouseholdPrizes, useHouseholdProfiles } from '../../lib/queries';
import { useUserStore } from '../../lib/store';

export default function ManagePrizesScreen() {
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

  // State for creating new prize
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedChildren, setSelectedChildren] = useState<string[]>([]);
  const [newPrize, setNewPrize] = useState({
    title: '',
    description: '',
    prize_type: 'points' as 'points' | 'completion',
    points_required: '',
    completion_period: 'week' as 'week' | 'month' | 'custom',
    completion_custom_days: '',
    prize_value: '',
    max_redemptions_per_period: '',
    cooldown_days: '0',
    min_age: '',
    max_age: '',
  });

  // Hooks
  const { data: prizes = [], isLoading } = useHouseholdPrizes(currentHouseholdId);
  const { data: householdProfiles = [] } = useHouseholdProfiles(currentHouseholdId);
  const createPrizeMutation = useCreatePrize(currentHouseholdId);

  const handleCreatePrize = async () => {
    if (!currentHouseholdId || !activeProfile?.id) {
      Alert.alert('Error', 'No active household or profile');
      return;
    }

    if (!newPrize.title.trim()) {
      Alert.alert('Error', 'Please enter a prize title');
      return;
    }

    if (selectedChildren.length === 0) {
      Alert.alert('Error', 'Please select at least one child for this prize');
      return;
    }

    if (newPrize.prize_type === 'points' && (!newPrize.points_required || parseInt(newPrize.points_required) <= 0)) {
      Alert.alert('Error', 'Please enter a valid number of points required');
      return;
    }

    if (newPrize.prize_type === 'completion' && newPrize.completion_period === 'custom' && (!newPrize.completion_custom_days || parseInt(newPrize.completion_custom_days) <= 0)) {
      Alert.alert('Error', 'Please enter valid custom completion days');
      return;
    }

    try {
      const prizeData = {
        household_id: currentHouseholdId,
        title: newPrize.title.trim(),
        description: newPrize.description.trim() || undefined,
        prize_type: newPrize.prize_type,
        points_required: newPrize.prize_type === 'points' ? parseInt(newPrize.points_required) : undefined,
        completion_period: newPrize.prize_type === 'completion' ? newPrize.completion_period : undefined,
        completion_custom_days: newPrize.prize_type === 'completion' && newPrize.completion_period === 'custom' 
          ? parseInt(newPrize.completion_custom_days) : undefined,
        target_scope: 'individual' as const,
        prize_category: 'privilege' as const, // Default category since we removed the UI
        eligible_user_ids: selectedChildren,
        prize_value: newPrize.prize_value ? parseFloat(newPrize.prize_value) : undefined,
        max_redemptions_per_period: newPrize.max_redemptions_per_period ? parseInt(newPrize.max_redemptions_per_period) : undefined,
        cooldown_days: parseInt(newPrize.cooldown_days) || 0,
        min_age: newPrize.min_age ? parseInt(newPrize.min_age) : undefined,
        max_age: newPrize.max_age ? parseInt(newPrize.max_age) : undefined,
        active: true,
        created_by: activeProfile.id,
      };

      await createPrizeMutation.mutateAsync(prizeData);
      
      // Reset form
      setNewPrize({
        title: '',
        description: '',
        prize_type: 'points',
        points_required: '',
        completion_period: 'week',
        completion_custom_days: '',
        prize_value: '',
        max_redemptions_per_period: '',
        cooldown_days: '0',
        min_age: '',
        max_age: '',
      });
      setSelectedChildren([]);
      setShowCreateForm(false);
      
      Alert.alert('Success', 'Prize created successfully!');
    } catch (error) {
      console.error('Error creating prize:', error);
      Alert.alert('Error', 'Failed to create prize. Please try again.');
    }
  };

  const formatPrizeType = (prize: any) => {
    if (prize.prize_type === 'points') {
      return `${prize.points_required} points`;
    } else {
      if (prize.completion_period === 'custom') {
        return `Complete all chores for ${prize.completion_custom_days} days`;
      }
      return `Complete all chores for the ${prize.completion_period}`;
    }
  };

  return (
    <ThemedBackground>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ScrollView className="flex-1">
          {/* Header */}
          <View className="px-4 pt-6 pb-4">
            <View className="flex-row items-center mb-4">
              <TouchableOpacity
                onPress={() => router.back()}
                className="p-2 rounded-xl bg-card"
              >
                <ThemedText className="text-2xl">←</ThemedText>
              </TouchableOpacity>
              <View className="flex-1 ml-4">
                <ThemedText className="text-2xl font-bold">Manage Prizes</ThemedText>
              </View>
            </View>
          </View>

          {/* Create New Prize Button */}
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
                {showCreateForm ? 'Cancel' : 'Create New Prize'}
              </ThemedText>
            </TouchableOpacity>
          </View>

          {/* Create Prize Form */}
          {showCreateForm && (
            <ThemedView className="mx-4 mb-6 p-4 rounded-2xl shadow-md">
              <ThemedText className="text-lg font-bold mb-4">Create New Prize</ThemedText>
              
              {/* Title */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Title *</ThemedText>
                <TextInput
                  value={newPrize.title}
                  onChangeText={(text) => setNewPrize(prev => ({ ...prev, title: text }))}
                  placeholder="Enter prize title"
                  className="border border-border rounded-xl p-3 text-base"
                  style={{ color: textColor, borderColor: borderColor }}
                  placeholderTextColor={textSecondary}
                />
              </View>

              {/* Description */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Description</ThemedText>
                <TextInput
                  value={newPrize.description}
                  onChangeText={(text) => setNewPrize(prev => ({ ...prev, description: text }))}
                  placeholder="Enter prize description"
                  multiline
                  numberOfLines={3}
                  className="border border-border rounded-xl p-3 text-base"
                  style={{ color: textColor, borderColor: borderColor, textAlignVertical: 'top' }}
                  placeholderTextColor={textSecondary}
                />
              </View>

              {/* Prize Type */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Prize Type *</ThemedText>
                <View className="flex-row space-x-2">
                  <TouchableOpacity
                    onPress={() => setNewPrize(prev => ({ ...prev, prize_type: 'points' }))}
                    style={{ 
                      backgroundColor: newPrize.prize_type === 'points' ? primaryColor : backgroundCard,
                      borderColor: newPrize.prize_type === 'points' ? primaryColor : borderColor,
                      borderWidth: 2
                    }}
                    className={`flex-1 p-3 rounded-xl`}
                  >
                    <ThemedText style={{
                      color: newPrize.prize_type === 'points' ? 'white' : textColor
                    }} className="text-center font-semibold">
                      Points
                    </ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setNewPrize(prev => ({ ...prev, prize_type: 'completion' }))}
                    style={{ 
                      backgroundColor: newPrize.prize_type === 'completion' ? primaryColor : backgroundCard,
                      borderColor: newPrize.prize_type === 'completion' ? primaryColor : borderColor,
                      borderWidth: 2
                    }}
                    className={`flex-1 p-3 rounded-xl`}
                  >
                    <ThemedText style={{
                      color: newPrize.prize_type === 'completion' ? 'white' : textColor
                    }} className="text-center font-semibold">
                      Completion
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Points Required (only for points type) */}
              {newPrize.prize_type === 'points' && (
                <View className="mb-4">
                  <ThemedText className="text-sm font-semibold mb-2">Points Required *</ThemedText>
                  <TextInput
                    value={newPrize.points_required}
                    onChangeText={(text) => setNewPrize(prev => ({ ...prev, points_required: text }))}
                    placeholder="Enter points required"
                    keyboardType="numeric"
                    className="border border-border rounded-xl p-3 text-base"
                    style={{ color: textColor, borderColor: borderColor }}
                    placeholderTextColor={textSecondary}
                  />
                </View>
              )}

              {/* Completion Period (only for completion type) */}
              {newPrize.prize_type === 'completion' && (
                <View className="mb-4">
                  <ThemedText className="text-sm font-semibold mb-2">Completion Period *</ThemedText>
                  <View className="flex-row space-x-2">
                    {['week', 'month', 'custom'].map((period) => (
                      <TouchableOpacity
                        key={period}
                        onPress={() => setNewPrize(prev => ({ ...prev, completion_period: period as any }))}
                        style={{ 
                          backgroundColor: newPrize.completion_period === period ? primaryColor : backgroundCard,
                          borderColor: newPrize.completion_period === period ? primaryColor : borderColor,
                          borderWidth: 2
                        }}
                        className={`flex-1 p-3 rounded-xl`}
                      >
                        <ThemedText style={{
                          color: newPrize.completion_period === period ? 'white' : textColor
                        }} className="text-center font-semibold capitalize">
                          {period}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </View>
                  
                  {newPrize.completion_period === 'custom' && (
                    <View className="mt-2">
                      <TextInput
                        value={newPrize.completion_custom_days}
                        onChangeText={(text) => setNewPrize(prev => ({ ...prev, completion_custom_days: text }))}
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

              {/* Select Children */}
              <View className="mb-4">
                <ThemedText className="text-sm font-semibold mb-2">Select Children *</ThemedText>
                <View className="flex-row flex-wrap gap-2">
                  {householdProfiles.filter(profile => profile.profile_type === 'kid').map((profile) => {
                    const isSelected = selectedChildren.includes(profile.id);
                    return (
                      <TouchableOpacity
                        key={profile.id}
                        onPress={() => {
                          if (isSelected) {
                            setSelectedChildren(prev => prev.filter(id => id !== profile.id));
                          } else {
                            setSelectedChildren(prev => [...prev, profile.id]);
                          }
                        }}
                        style={{
                          backgroundColor: isSelected ? primaryColor : backgroundCard,
                          borderColor: isSelected ? primaryColor : borderColor,
                          borderWidth: 2,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 12,
                          marginBottom: 8
                        }}
                      >
                        <ThemedText style={{
                          color: isSelected ? 'white' : textColor,
                          fontWeight: '600'
                        }}>
                          {profile.display_name}
                        </ThemedText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {householdProfiles.filter(profile => profile.profile_type === 'kid').length === 0 && (
                  <ThemedText className="text-secondary text-sm">No children found in household</ThemedText>
                )}
              </View>



              {/* Create Button */}
              <TouchableOpacity
                onPress={handleCreatePrize}
                disabled={createPrizeMutation.isPending}
                style={{
                  backgroundColor: createPrizeMutation.isPending ? '#6b7280' : '#10b981',
                  padding: 16,
                  borderRadius: 12,
                  opacity: createPrizeMutation.isPending ? 0.7 : 1
                }}
              >
                <ThemedText style={{ color: 'white', textAlign: 'center', fontWeight: 'bold', fontSize: 18 }}>
                  {createPrizeMutation.isPending ? 'Creating...' : 'Create Prize'}
                </ThemedText>
              </TouchableOpacity>
            </ThemedView>
          )}

          {/* Existing Prizes List */}
          <View className="px-4">
            <ThemedText className="text-xl font-bold mb-4">Existing Prizes</ThemedText>
            
            {isLoading ? (
              <ThemedView className="p-6 rounded-2xl shadow-md">
                <ThemedText className="text-center text-secondary">Loading prizes...</ThemedText>
              </ThemedView>
            ) : prizes.length === 0 ? (
              <ThemedView className="p-6 rounded-2xl shadow-md">
                <ThemedText className="text-center text-secondary">No prizes created yet</ThemedText>
                <ThemedText className="text-center text-muted text-sm mt-2">
                  Create your first prize to motivate your kids!
                </ThemedText>
              </ThemedView>
            ) : (
              prizes.map((prize) => (
                <ThemedView key={prize.id} className="mb-4 p-4 rounded-2xl shadow-md">
                  <View className="flex-row justify-between items-start mb-2">
                    <View className="flex-1">
                      <ThemedText className="text-lg font-bold">{prize.title}</ThemedText>
                      {prize.description && (
                        <ThemedText className="text-secondary text-sm mt-1">{prize.description}</ThemedText>
                      )}
                    </View>
                    <View className={`px-3 py-1 rounded-full ${prize.active ? 'bg-success' : 'bg-muted'}`}>
                      <ThemedText className="text-white text-xs font-semibold">
                        {prize.active ? 'Active' : 'Inactive'}
                      </ThemedText>
                    </View>
                  </View>
                  
                  <View className="flex-row flex-wrap gap-2 mt-2">
                    <View className="bg-primary px-2 py-1 rounded-full">
                      <ThemedText className="text-white text-xs font-semibold">
                        {formatPrizeType(prize)}
                      </ThemedText>
                    </View>
                    <View className="bg-secondary px-2 py-1 rounded-full">
                      <ThemedText className="text-white text-xs font-semibold capitalize">
                        {prize.target_scope === 'individual' ? 'Individual' : 'Group'}
                      </ThemedText>
                    </View>
                  </View>
                  
                  {prize.prize_value && (
                    <ThemedText className="text-success font-semibold mt-2">
                      Value: ${prize.prize_value}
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