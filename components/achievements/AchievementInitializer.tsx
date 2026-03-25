/**
 * Achievement System Initialization Component
 * 
 * This component helps initialize the achievement system from within the app
 */

import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import React, { useEffect, useState } from 'react';
import { Alert, TouchableOpacity } from 'react-native';
import { ACHIEVEMENT_TEMPLATES } from '../../lib/achievements/templates';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export const AchievementInitializer: React.FC = () => {
  const [isInitialized, setIsInitialized] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { activeProfile } = useUserStore();

  useEffect(() => {
    checkInitialization();
  }, []);

  const checkInitialization = async () => {
    try {
      const { data, error } = await supabase
        .from('achievements')
        .select('id')
        .limit(1);

      if (error) {
        console.error('Error checking achievements:', error);
        setIsInitialized(false);
        return;
      }

      setIsInitialized(data && data.length > 0);
    } catch (error) {
      console.error('Failed to check achievements:', error);
      setIsInitialized(false);
    }
  };

  const initializeAchievements = async () => {
    if (isLoading) return;
    setIsLoading(true);

    try {
      // Convert templates to database format
      const achievements = ACHIEVEMENT_TEMPLATES.map(template => ({
        title: template.title,
        description: template.description,
        category: template.category,
        type: template.type,
        trigger: template.trigger,
        icon: template.icon,
        color: template.color,
        rarity: template.rarity,
        requirements: template.requirements,
        points: template.points,
        hidden: template.hidden || false,
        household_id: null, // Global achievements
      }));

      const { data, error } = await supabase
        .from('achievements')
        .insert(achievements)
        .select();

      if (error) {
        console.error('Error inserting achievements:', error);
        Alert.alert('Error', 'Failed to initialize achievements: ' + error.message);
        return;
      }

      setIsInitialized(true);
      Alert.alert(
        'Success!', 
        `🎯 Successfully initialized ${data?.length || 0} achievements!\n\n` +
        `Categories: ${[...new Set(ACHIEVEMENT_TEMPLATES.map(a => a.category))].join(', ')}\n` +
        `Total Points: ${ACHIEVEMENT_TEMPLATES.reduce((sum, a) => sum + a.points, 0)}`
      );

    } catch (error) {
      console.error('Failed to initialize achievements:', error);
      Alert.alert('Error', 'Failed to initialize achievements');
    } finally {
      setIsLoading(false);
    }
  };

  // Only show for admin/parent users
  if (!activeProfile || (activeProfile.profile_type !== 'parent' && activeProfile.role !== 'admin')) {
    return null;
  }

  if (isInitialized === null) {
    return (
      <ThemedView style={{ padding: 16, borderRadius: 12, marginBottom: 16, backgroundColor: '#f0f0f0' }}>
        <ThemedText style={{ textAlign: 'center' }}>
          Checking achievement system...
        </ThemedText>
      </ThemedView>
    );
  }

  if (isInitialized) {
    return (
      <ThemedView style={{ padding: 16, borderRadius: 12, marginBottom: 16, backgroundColor: '#d4edda' }}>
        <ThemedText style={{ textAlign: 'center', color: '#155724' }}>
          ✅ Achievement system is initialized ({ACHIEVEMENT_TEMPLATES.length} achievements available)
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={{ padding: 16, borderRadius: 12, marginBottom: 16, backgroundColor: '#f8d7da' }}>
      <ThemedText style={{ textAlign: 'center', marginBottom: 12, color: '#721c24' }}>
        🎯 Achievement system not initialized
      </ThemedText>
      <TouchableOpacity 
        onPress={initializeAchievements}
        disabled={isLoading}
        style={{
          backgroundColor: isLoading ? '#ccc' : '#007AFF',
          padding: 12,
          borderRadius: 8,
          alignItems: 'center'
        }}
      >
        <ThemedText style={{ color: 'white', fontWeight: '600' }}>
          {isLoading ? '⏳ Initializing...' : '🚀 Initialize Achievements'}
        </ThemedText>
      </TouchableOpacity>
      <ThemedText style={{ fontSize: 12, marginTop: 8, textAlign: 'center', color: '#666' }}>
        This will add {ACHIEVEMENT_TEMPLATES.length} predefined achievements to the system
      </ThemedText>
    </ThemedView>
  );
};