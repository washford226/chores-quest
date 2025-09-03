import React, { useEffect, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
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

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.title}>Quest Progress</ThemedText>
          <ThemedText style={styles.subtitle}>
            {activeProfile?.display_name || 'Adventurer'}'s Journey
          </ThemedText>
        </View>

        {/* XP Card */}
        <View style={styles.xpCard}>
          <View style={styles.xpHeader}>
            <ThemedText style={styles.xpLabel}>Total Experience</ThemedText>
            <ThemedText style={styles.xpValue}>{stats.totalXP.toLocaleString()} XP</ThemedText>
          </View>
          <View style={styles.xpBar}>
            <View style={[styles.xpProgress, { width: `${(xpProgress?.progress || 0) * 100}%` }]} />
          </View>
          <ThemedText style={styles.xpNext}>
            {xpProgress ? `${Math.max(0, xpProgress.nextLevelXP - xpProgress.currentLevelXP)} XP to next level` : '0 XP to next level'}
          </ThemedText>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>{stats.currentStreak}</ThemedText>
            <ThemedText style={styles.statLabel}>Current Streak</ThemedText>
            <ThemedText style={styles.statEmoji}>🔥</ThemedText>
          </View>

          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>{stats.completedToday}</ThemedText>
            <ThemedText style={styles.statLabel}>Today's Quests</ThemedText>
            <ThemedText style={styles.statEmoji}>⭐</ThemedText>
          </View>

          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>{stats.completedThisWeek}</ThemedText>
            <ThemedText style={styles.statLabel}>This Week</ThemedText>
            <ThemedText style={styles.statEmoji}>📅</ThemedText>
          </View>

          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>#{stats.currentLevel}</ThemedText>
            <ThemedText style={styles.statLabel}>Current Level</ThemedText>
            <ThemedText style={styles.statEmoji}>🏆</ThemedText>
          </View>
        </View>

        {/* Achievement Section - Coming Soon */}
        <View style={styles.achievementSection}>
          <ThemedText style={styles.sectionTitle}>Achievements</ThemedText>
          
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyStateEmoji}>�</ThemedText>
            <ThemedText style={styles.emptyStateText}>
              Complete quests to unlock achievements!
            </ThemedText>
          </View>
        </View>

        {/* Monthly Summary */}
        <View style={styles.summarySection}>
          <ThemedText style={styles.sectionTitle}>This Month's Summary</ThemedText>
          
          <View style={styles.summaryRow}>
            <ThemedText style={styles.summaryLabel}>Total Chores Completed:</ThemedText>
            <ThemedText style={styles.summaryValue}>{stats.completedThisMonth}</ThemedText>
          </View>
          
          <View style={styles.summaryRow}>
            <ThemedText style={styles.summaryLabel}>Current Level:</ThemedText>
            <ThemedText style={styles.summaryValue}>Level {stats.currentLevel}</ThemedText>
          </View>
          
          <View style={styles.summaryRow}>
            <ThemedText style={styles.summaryLabel}>Total XP:</ThemedText>
            <ThemedText style={styles.summaryValue}>{stats.totalXP} XP</ThemedText>
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  xpCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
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
    color: '#7f8c8d',
  },
  xpValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#34C759',
  },
  xpBar: {
    height: 8,
    backgroundColor: '#e9ecef',
    borderRadius: 4,
    marginBottom: 8,
  },
  xpProgress: {
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 4,
  },
  xpNext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    width: (screenWidth - 60) / 2,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 8,
  },
  statEmoji: {
    fontSize: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  achievementSection: {
    marginBottom: 20,
  },
  achievementCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  achievementIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f8f9fa',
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
    color: '#2c3e50',
    marginBottom: 4,
  },
  achievementDesc: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  summarySection: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 100, // Extra space for tab bar
    shadowColor: '#000',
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
    borderBottomColor: '#f1f3f4',
  },
  summaryLabel: {
    fontSize: 16,
    color: '#7f8c8d',
    flex: 1,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 20,
  },
  emptyStateEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
  },
});
