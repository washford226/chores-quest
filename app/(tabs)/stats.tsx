import React, { useEffect, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useTheme, useThemeColor } from '@/contexts/ThemeContext';
import { calculateXPProgress, useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

const screenWidth = Dimensions.get('window').width;

export default function StatsScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const [completionStats, setCompletionStats] = useState({
    completedToday: 0,
    completedThisWeek: 0,
    completedThisMonth: 0,
    currentStreak: 0,
  });

  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundSecondary = useThemeColor('backgroundSecondary');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const textMuted = useThemeColor('textMuted');
  const borderColor = useThemeColor('border');
  const errorColor = useThemeColor('error');

  // Calculate real stats from profile data
  const xpProgress = activeProfile ? calculateXPProgress(activeProfile.total_xp) : null;
  
  const stats = {
    totalXP: activeProfile?.total_xp || 0,
    currentLevel: xpProgress?.level || 1,
    ...completionStats,
  };

  useEffect(() => {
    if (activeProfile?.id) {
      loadCompletionStats();
    }
  }, [activeProfile?.id]);

  const loadCompletionStats = async () => {
    if (!activeProfile?.id) return;

    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      
      // Get start of week (assuming week starts on Sunday)
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      const weekStartStr = weekStart.toISOString().split('T')[0];
      
      // Get start of month
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthStartStr = monthStart.toISOString().split('T')[0];

      // Today's completions
      const { data: todayData, error: todayError } = await supabase
        .from('chore_instances')
        .select('id')
        .eq('assigned_to', activeProfile.id)
        .eq('status', 'completed')
        .gte('completed_at', `${today}T00:00:00.000Z`)
        .lt('completed_at', `${today}T23:59:59.999Z`);

      // This week's completions
      const { data: weekData, error: weekError } = await supabase
        .from('chore_instances')
        .select('id')
        .eq('assigned_to', activeProfile.id)
        .eq('status', 'completed')
        .gte('completed_at', `${weekStartStr}T00:00:00.000Z`);

      // This month's completions
      const { data: monthData, error: monthError } = await supabase
        .from('chore_instances')
        .select('id')
        .eq('assigned_to', activeProfile.id)
        .eq('status', 'completed')
        .gte('completed_at', `${monthStartStr}T00:00:00.000Z`);

      if (todayError || weekError || monthError) {
        console.error('Error loading completion stats:', { todayError, weekError, monthError });
        return;
      }

      setCompletionStats({
        completedToday: todayData?.length || 0,
        completedThisWeek: weekData?.length || 0,
        completedThisMonth: monthData?.length || 0,
        currentStreak: 0, // TODO: Implement streak calculation
      });
    } catch (error) {
      console.error('Error loading completion stats:', error);
    }
  };

  const { currentTheme } = useTheme();
  const xpGoldColor = useThemeColor('xpGold');
  const successColor = useThemeColor('success');
  const cardBackgroundColor = useThemeColor('backgroundCard');

  // Create dynamic styles
  const styles = createStyles({
    primaryColor,
    backgroundColor,
    backgroundSecondary,
    backgroundCard,
    textColor,
    textSecondary,
    textMuted,
    borderColor,
    successColor,
    errorColor,
  });

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={styles.container}>
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          className="flex-1"
        >
        {/* Header */}
        <View style={styles.header} className="items-center pt-10 pb-8">
          <ThemedText type="title" className="text-3xl font-bold mb-2">Quest Progress</ThemedText>
          <ThemedText type="secondary" className="text-base opacity-80">
            {activeProfile?.display_name || 'Adventurer'}'s Journey
          </ThemedText>
        </View>

        {/* XP Card */}
        <ThemedView style={styles.xpCard} themeColor="backgroundCard" className="mx-1 mb-8 p-5 rounded-2xl shadow-lg">
          <View style={styles.xpHeader} className="flex-row justify-between items-center mb-4">
            <ThemedText type="secondary" className="text-base">Total Experience</ThemedText>
            <ThemedText style={[styles.xpValue, { color: xpGoldColor }]} className="text-2xl font-bold">
              {stats.totalXP.toLocaleString()} XP
            </ThemedText>
          </View>
          <View style={styles.xpBar} className="h-3 rounded-full mb-3 overflow-hidden">
            <View 
              style={[styles.xpProgress, { backgroundColor: xpGoldColor, width: `${(xpProgress?.progress || 0) * 100}%` }]} 
              className="h-full rounded-full transition-all duration-500"
            />
          </View>
          <ThemedText type="muted" style={styles.xpNext} className="text-center text-sm">
            {xpProgress ? `${Math.max(0, xpProgress.nextLevelXP - xpProgress.currentLevelXP)} XP to next level` : '0 XP to next level'}
          </ThemedText>
        </ThemedView>

        {/* Stats Grid */}
        <View style={styles.statsGrid} className="flex-row flex-wrap justify-between px-1 mb-8">
          <View style={styles.statCard} className="bg-card rounded-2xl p-4 items-center shadow-md mb-4 transform hover:scale-105 transition-transform duration-200">
            <ThemedText style={styles.statEmoji} className="text-3xl mb-2">🔥</ThemedText>
            <ThemedText style={styles.statValue} className="text-3xl font-bold mb-1">{stats.currentStreak}</ThemedText>
            <ThemedText style={styles.statLabel} className="text-sm text-center opacity-70">Current Streak</ThemedText>
          </View>

          <View style={styles.statCard} className="bg-card rounded-2xl p-4 items-center shadow-md mb-4 transform hover:scale-105 transition-transform duration-200">
            <ThemedText style={styles.statEmoji} className="text-3xl mb-2">⭐</ThemedText>
            <ThemedText style={styles.statValue} className="text-3xl font-bold mb-1">{stats.completedToday}</ThemedText>
            <ThemedText style={styles.statLabel} className="text-sm text-center opacity-70">Today's Quests</ThemedText>
          </View>

          <View style={styles.statCard} className="bg-card rounded-2xl p-4 items-center shadow-md mb-4 transform hover:scale-105 transition-transform duration-200">
            <ThemedText style={styles.statEmoji} className="text-3xl mb-2">📅</ThemedText>
            <ThemedText style={styles.statValue} className="text-3xl font-bold mb-1">{stats.completedThisWeek}</ThemedText>
            <ThemedText style={styles.statLabel} className="text-sm text-center opacity-70">This Week</ThemedText>
          </View>

          <View style={styles.statCard} className="bg-card rounded-2xl p-4 items-center shadow-md mb-4 transform hover:scale-105 transition-transform duration-200">
            <ThemedText style={styles.statEmoji} className="text-3xl mb-2">🏆</ThemedText>
            <ThemedText style={styles.statValue} className="text-3xl font-bold mb-1">#{stats.currentLevel}</ThemedText>
            <ThemedText style={styles.statLabel} className="text-sm text-center opacity-70">Current Level</ThemedText>
          </View>
        </View>

        {/* Achievement Section - Coming Soon */}
        <View style={styles.achievementSection} className="mb-8">
          <ThemedText style={styles.sectionTitle} className="text-xl font-semibold mb-4">Achievements</ThemedText>
          
          <View style={styles.emptyState} className="items-center py-8 px-6 bg-card rounded-2xl shadow-sm">
            <ThemedText style={styles.emptyStateEmoji} className="text-5xl mb-3">🏅</ThemedText>
            <ThemedText style={styles.emptyStateText} className="text-base text-center opacity-70">
              Complete quests to unlock achievements!
            </ThemedText>
          </View>
        </View>

        {/* Monthly Summary */}
        <View style={styles.summarySection} className="bg-card rounded-2xl p-6 mb-24 shadow-lg">
          <ThemedText style={styles.sectionTitle} className="text-xl font-semibold mb-4">This Month's Summary</ThemedText>
          
          <View style={styles.summaryRow} className="flex-row justify-between items-center py-3 border-b border-opacity-20">
            <ThemedText style={styles.summaryLabel} className="text-base flex-1">Total Chores Completed:</ThemedText>
            <ThemedText style={styles.summaryValue} className="text-base font-semibold">{stats.completedThisMonth}</ThemedText>
          </View>
          
          <View style={styles.summaryRow} className="flex-row justify-between items-center py-3 border-b border-opacity-20">
            <ThemedText style={styles.summaryLabel} className="text-base flex-1">Current Level:</ThemedText>
            <ThemedText style={styles.summaryValue} className="text-base font-semibold">Level {stats.currentLevel}</ThemedText>
          </View>
          
          <View style={styles.summaryRow} className="flex-row justify-between items-center py-3">
            <ThemedText style={styles.summaryLabel} className="text-base flex-1">Total XP:</ThemedText>
            <ThemedText style={styles.summaryValue} className="text-base font-semibold">{stats.totalXP} XP</ThemedText>
          </View>
        </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

// Dynamic styles that use theme colors
const createStyles = (colors: {
  primaryColor: string;
  backgroundColor: string;
  backgroundSecondary: string;
  backgroundCard: string;
  textColor: string;
  textSecondary: string;
  textMuted: string;
  borderColor: string;
  successColor: string;
  errorColor: string;
}) => StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor will be set dynamically via theme
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    paddingTop: 40,
    paddingBottom: 30,
    alignItems: 'center',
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
  xpCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 32,
    marginHorizontal: 4,
    shadowColor: colors.textColor,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  xpLabel: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  xpValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.successColor,
  },
  xpBar: {
    height: 8,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 4,
    marginBottom: 8,
  },
  xpProgress: {
    height: '100%',
    backgroundColor: colors.successColor,
    borderRadius: 4,
  },
  xpNext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
    paddingHorizontal: 4,
  },
  statCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 14,
    width: (screenWidth - 60) / 2,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: colors.textColor,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textColor,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  statEmoji: {
    fontSize: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 16,
  },
  achievementSection: {
    marginBottom: 32,
  },
  achievementCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    marginHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: colors.textColor,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  achievementIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  achievementEmoji: {
    fontSize: 24,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 4,
  },
  achievementDesc: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  summarySection: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 20,
    marginBottom: 100, // Extra space for tab bar
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderColor,
  },
  summaryLabel: {
    fontSize: 16,
    color: colors.textSecondary,
    flex: 1,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textColor,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    marginBottom: 20,
  },
  emptyStateEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyStateText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});