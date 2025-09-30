/**
 * Pet Screen - Dragon Companion
 * Main screen for interacting with the user's dragon pet
 */

import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DragonMood, DragonPet } from '@/components/DragonPet';
import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useUserStore } from '@/lib/store';

export default function PetScreen() {
  const { activeProfile } = useUserStore();
  const [dragonMood, setDragonMood] = useState<DragonMood>('neutral');
  const [dragonStats, setDragonStats] = useState({
    happiness: 75,
    hunger: 60,
    energy: 80,
    affection: 50,
  });

  const primaryColor = useThemeColor('primary');
  const backgroundCard = useThemeColor('backgroundCard');
  const successColor = useThemeColor('success');
  const xpGoldColor = useThemeColor('xpGold');

  // Determine dragon mood based on stats
  useEffect(() => {
    const { happiness, hunger, energy } = dragonStats;
    const averageWellbeing = (happiness + (100 - hunger) + energy) / 3;

    if (averageWellbeing >= 80) {
      setDragonMood('happy');
    } else if (averageWellbeing >= 60) {
      setDragonMood('neutral');
    } else if (averageWellbeing >= 40) {
      setDragonMood('sad');
    } else {
      setDragonMood('sleeping');
    }
  }, [dragonStats]);

  const handleFeed = () => {
    setDragonStats(prev => ({
      ...prev,
      hunger: Math.max(0, prev.hunger - 20),
      happiness: Math.min(100, prev.happiness + 10),
      affection: Math.min(100, prev.affection + 5),
    }));
  };

  const handlePet = () => {
    setDragonStats(prev => ({
      ...prev,
      happiness: Math.min(100, prev.happiness + 15),
      affection: Math.min(100, prev.affection + 10),
      energy: Math.max(0, prev.energy - 5),
    }));
  };

  const handlePlay = () => {
    setDragonStats(prev => ({
      ...prev,
      happiness: Math.min(100, prev.happiness + 20),
      energy: Math.max(0, prev.energy - 15),
      hunger: Math.min(100, prev.hunger + 10),
      affection: Math.min(100, prev.affection + 8),
    }));
  };

  const getStatColor = (value: number) => {
    if (value >= 80) return successColor;
    if (value >= 60) return xpGoldColor;
    if (value >= 40) return '#FF9500';
    return '#FF3B30';
  };

  const getStatEmoji = (statName: string) => {
    switch (statName) {
      case 'happiness': return '😊';
      case 'hunger': return '🍖';
      case 'energy': return '⚡';
      case 'affection': return '💖';
      default: return '📊';
    }
  };

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={styles.container}>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={[styles.header, { backgroundColor: backgroundCard }]}>
            <ThemedText type="title" style={styles.headerTitle}>
              🐉 Your Dragon Companion
            </ThemedText>
            <ThemedText style={styles.headerSubtitle}>
              Meet {activeProfile?.display_name || 'Your'}'s loyal dragon friend!
            </ThemedText>
          </View>

          {/* Dragon Pet Component */}
          <DragonPet
            mood={dragonMood}
            onFeed={handleFeed}
            onPet={handlePet}
            onPlay={handlePlay}
          />

          {/* Dragon Stats */}
          <ThemedView style={[styles.statsContainer, { backgroundColor: backgroundCard }]}>
            <ThemedText type="defaultSemiBold" style={styles.statsTitle}>
              Dragon Stats
            </ThemedText>
            
            <View style={styles.statsGrid}>
              {Object.entries(dragonStats).map(([statName, value]) => (
                <View key={statName} style={styles.statItem}>
                  <View style={styles.statHeader}>
                    <ThemedText style={styles.statEmoji}>
                      {getStatEmoji(statName)}
                    </ThemedText>
                    <ThemedText style={styles.statName}>
                      {statName.charAt(0).toUpperCase() + statName.slice(1)}
                    </ThemedText>
                  </View>
                  
                  <View style={styles.statBar}>
                    <View 
                      style={[
                        styles.statFill, 
                        { 
                          width: `${value}%`,
                          backgroundColor: getStatColor(value),
                        }
                      ]} 
                    />
                  </View>
                  
                  <ThemedText style={styles.statValue}>
                    {value}/100
                  </ThemedText>
                </View>
              ))}
            </View>
          </ThemedView>

          {/* Dragon Info */}
          <ThemedView style={[styles.infoContainer, { backgroundColor: backgroundCard }]}>
            <ThemedText type="defaultSemiBold" style={styles.infoTitle}>
              🏰 Dragon Lore
            </ThemedText>
            <ThemedText style={styles.infoText}>
              This noble dragon has chosen you as their companion on your quest adventures. 
              Keep them happy and well-fed, and they'll be your most loyal ally in completing 
              household quests and earning rewards!
            </ThemedText>
            
            <ThemedText style={styles.tipText}>
              💡 <ThemedText style={styles.tipBold}>Tip:</ThemedText> Completing more chores 
              will help you earn dragon treats and toys!
            </ThemedText>
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    padding: 20,
    paddingTop: 10,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  headerTitle: {
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    textAlign: 'center',
    opacity: 0.7,
  },
  statsContainer: {
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statsTitle: {
    textAlign: 'center',
    marginBottom: 20,
    fontSize: 18,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    marginBottom: 20,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  statName: {
    fontSize: 14,
    fontWeight: '600',
  },
  statBar: {
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  statFill: {
    height: '100%',
    borderRadius: 4,
  },
  statValue: {
    fontSize: 12,
    textAlign: 'right',
    opacity: 0.7,
  },
  infoContainer: {
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  infoTitle: {
    marginBottom: 16,
    fontSize: 18,
  },
  infoText: {
    lineHeight: 22,
    marginBottom: 16,
    opacity: 0.8,
  },
  tipText: {
    lineHeight: 20,
    opacity: 0.7,
  },
  tipBold: {
    fontWeight: 'bold',
  },
});