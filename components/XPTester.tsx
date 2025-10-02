import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import React, { useState } from 'react';
import { Alert, TouchableOpacity, View } from 'react-native';
import { useHouseholdRewards } from '../lib/queries';
import { calculateXPProgress, useUserStore } from '../lib/store';
import { supabase } from '../lib/supabase';

/**
 * XP Testing Component
 * 
 * This is a temporary testing component to verify XP and rewards functionality.
 * Add this to any screen temporarily to test the system.
 * 
 * Usage:
 * 1. Import and add <XPTester /> to any screen
 * 2. Use the buttons to test different scenarios
 * 3. Remove when testing is complete
 */
export const XPTester = () => {
  const { activeProfile, setActiveProfile } = useUserStore();
  const { data: rewards = [] } = useHouseholdRewards(activeProfile?.household_id);
  const [isLoading, setIsLoading] = useState(false);

  const addXP = async (amount: number) => {
    if (!activeProfile || isLoading) return;
    
    setIsLoading(true);
    try {
      const oldXP = activeProfile.total_xp || 0;
      const newXP = oldXP + amount;
      const oldLevel = calculateXPProgress(oldXP).level;
      const newLevel = calculateXPProgress(newXP).level;
      
      // Update profile in database
      const { error } = await supabase
        .from('profiles')
        .update({ total_xp: newXP })
        .eq('id', activeProfile.id);
      
      if (error) {
        Alert.alert('Error', 'Failed to update XP: ' + error.message);
        return;
      }
      
      // Update local state
      setActiveProfile({
        ...activeProfile,
        total_xp: newXP
      });
      
      // Show results
      const leveledUp = newLevel > oldLevel;
      const affordableRewards = rewards.filter(reward => 
        reward.reward_type === 'points' && newXP >= (reward.points_required || 0)
      );
      
      Alert.alert(
        'XP Added!',
        `Added ${amount} XP\n` +
        `Total XP: ${oldXP} → ${newXP}\n` +
        `Level: ${oldLevel} → ${newLevel}${leveledUp ? ' 🎉 LEVEL UP!' : ''}\n` +
        `Available Rewards: ${affordableRewards.length}`,
        [{ text: 'OK' }]
      );
      
    } catch (error) {
      Alert.alert('Error', 'Failed to add XP');
    } finally {
      setIsLoading(false);
    }
  };

  const resetXP = async () => {
    if (!activeProfile || isLoading) return;
    
    Alert.alert(
      'Reset XP',
      'This will reset your XP to 0. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            try {
              const { error } = await supabase
                .from('profiles')
                .update({ total_xp: 0 })
                .eq('id', activeProfile.id);
              
              if (error) {
                Alert.alert('Error', 'Failed to reset XP');
                return;
              }
              
              setActiveProfile({
                ...activeProfile,
                total_xp: 0
              });
              
              Alert.alert('Success', 'XP reset to 0');
            } catch (error) {
              Alert.alert('Error', 'Failed to reset XP');
            } finally {
              setIsLoading(false);
            }
          }
        }
      ]
    );
  };

  const showCurrentStatus = () => {
    if (!activeProfile) return;
    
    const currentXP = activeProfile.total_xp || 0;
    const progress = calculateXPProgress(currentXP);
    const affordableRewards = rewards.filter(reward => 
      reward.reward_type === 'points' && currentXP >= (reward.points_required || 0)
    );
    
    Alert.alert(
      'Current Status',
      `Profile: ${activeProfile.display_name}\n` +
      `Total XP: ${currentXP}\n` +
      `Level: ${progress.level}\n` +
      `Progress: ${Math.round(progress.progress * 100)}%\n` +
      `XP to Next Level: ${progress.nextLevelXP - progress.currentLevelXP}\n` +
      `Available Rewards: ${affordableRewards.length}\n` +
      `Total Rewards: ${rewards.length}`,
      [{ text: 'OK' }]
    );
  };

  if (!activeProfile) {
    return (
      <ThemedView style={{ padding: 16, margin: 16, borderRadius: 8, backgroundColor: '#f0f0f0' }}>
        <ThemedText style={{ textAlign: 'center', color: '#666' }}>
          No active profile - XP Tester not available
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={{ 
      padding: 16, 
      margin: 16, 
      borderRadius: 8, 
      backgroundColor: '#f9f9f9',
      borderWidth: 2,
      borderColor: '#e0e0e0'
    }}>
      <ThemedText style={{ 
        fontSize: 18, 
        fontWeight: 'bold', 
        textAlign: 'center', 
        marginBottom: 16,
        color: '#333'
      }}>
        🧪 XP Testing Panel
      </ThemedText>
      
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <TouchableOpacity
          style={{ 
            backgroundColor: '#4CAF50', 
            padding: 12, 
            borderRadius: 8, 
            flex: 1, 
            minWidth: '45%',
            opacity: isLoading ? 0.6 : 1
          }}
          onPress={() => addXP(10)}
          disabled={isLoading}
        >
          <ThemedText style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
            +10 XP
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ 
            backgroundColor: '#2196F3', 
            padding: 12, 
            borderRadius: 8, 
            flex: 1, 
            minWidth: '45%',
            opacity: isLoading ? 0.6 : 1
          }}
          onPress={() => addXP(50)}
          disabled={isLoading}
        >
          <ThemedText style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
            +50 XP
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ 
            backgroundColor: '#FF9800', 
            padding: 12, 
            borderRadius: 8, 
            flex: 1, 
            minWidth: '45%',
            opacity: isLoading ? 0.6 : 1
          }}
          onPress={() => addXP(100)}
          disabled={isLoading}
        >
          <ThemedText style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
            +100 XP
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ 
            backgroundColor: '#9C27B0', 
            padding: 12, 
            borderRadius: 8, 
            flex: 1, 
            minWidth: '45%',
            opacity: isLoading ? 0.6 : 1
          }}
          onPress={showCurrentStatus}
          disabled={isLoading}
        >
          <ThemedText style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
            Status
          </ThemedText>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={{ 
          backgroundColor: '#f44336', 
          padding: 12, 
          borderRadius: 8, 
          marginTop: 8,
          opacity: isLoading ? 0.6 : 1
        }}
        onPress={resetXP}
        disabled={isLoading}
      >
        <ThemedText style={{ color: 'white', textAlign: 'center', fontWeight: 'bold' }}>
          🔄 Reset XP to 0
        </ThemedText>
      </TouchableOpacity>

      <ThemedText style={{ 
        fontSize: 12, 
        textAlign: 'center', 
        marginTop: 8, 
        color: '#666',
        fontStyle: 'italic'
      }}>
        Current XP: {activeProfile.total_xp || 0} | Level: {calculateXPProgress(activeProfile.total_xp || 0).level}
      </ThemedText>
    </ThemedView>
  );
};

export default XPTester;