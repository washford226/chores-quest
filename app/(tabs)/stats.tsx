import React from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useCurrentProfile } from '../../store/appState';

const screenWidth = Dimensions.get('window').width;

export default function StatsScreen() {
  const currentProfile = useCurrentProfile();

  // Mock data - these will come from your database queries later
  const mockStats = {
    totalXP: 1250,
    currentStreak: 7,
    longestStreak: 14,
    completedToday: 3,
    completedThisWeek: 18,
    completedThisMonth: 67,
    totalChoresCompleted: 234,
    favoriteChore: 'Take out trash',
    rank: 2,
    totalHouseholdMembers: 4
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.title}>Quest Progress</ThemedText>
          <ThemedText style={styles.subtitle}>
            {currentProfile?.display_name || 'Adventurer'}'s Journey
          </ThemedText>
        </View>

        {/* XP Card */}
        <View style={styles.xpCard}>
          <View style={styles.xpHeader}>
            <ThemedText style={styles.xpLabel}>Total Experience</ThemedText>
            <ThemedText style={styles.xpValue}>{mockStats.totalXP.toLocaleString()} XP</ThemedText>
          </View>
          <View style={styles.xpBar}>
            <View style={[styles.xpProgress, { width: '75%' }]} />
          </View>
          <ThemedText style={styles.xpNext}>250 XP to next level</ThemedText>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>{mockStats.currentStreak}</ThemedText>
            <ThemedText style={styles.statLabel}>Current Streak</ThemedText>
            <ThemedText style={styles.statEmoji}>🔥</ThemedText>
          </View>

          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>{mockStats.completedToday}</ThemedText>
            <ThemedText style={styles.statLabel}>Today's Quests</ThemedText>
            <ThemedText style={styles.statEmoji}>⭐</ThemedText>
          </View>

          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>{mockStats.completedThisWeek}</ThemedText>
            <ThemedText style={styles.statLabel}>This Week</ThemedText>
            <ThemedText style={styles.statEmoji}>📅</ThemedText>
          </View>

          <View style={styles.statCard}>
            <ThemedText style={styles.statValue}>#{mockStats.rank}</ThemedText>
            <ThemedText style={styles.statLabel}>Household Rank</ThemedText>
            <ThemedText style={styles.statEmoji}>🏆</ThemedText>
          </View>
        </View>

        {/* Achievement Section */}
        <View style={styles.achievementSection}>
          <ThemedText style={styles.sectionTitle}>Recent Achievements</ThemedText>
          
          <View style={styles.achievementCard}>
            <View style={styles.achievementIcon}>
              <ThemedText style={styles.achievementEmoji}>🌟</ThemedText>
            </View>
            <View style={styles.achievementInfo}>
              <ThemedText style={styles.achievementName}>Weekly Warrior</ThemedText>
              <ThemedText style={styles.achievementDesc}>Completed 15+ chores this week</ThemedText>
            </View>
          </View>

          <View style={styles.achievementCard}>
            <View style={styles.achievementIcon}>
              <ThemedText style={styles.achievementEmoji}>🔥</ThemedText>
            </View>
            <View style={styles.achievementInfo}>
              <ThemedText style={styles.achievementName}>Streak Master</ThemedText>
              <ThemedText style={styles.achievementDesc}>7-day completion streak</ThemedText>
            </View>
          </View>
        </View>

        {/* Monthly Summary */}
        <View style={styles.summarySection}>
          <ThemedText style={styles.sectionTitle}>This Month's Summary</ThemedText>
          
          <View style={styles.summaryRow}>
            <ThemedText style={styles.summaryLabel}>Total Chores Completed:</ThemedText>
            <ThemedText style={styles.summaryValue}>{mockStats.completedThisMonth}</ThemedText>
          </View>
          
          <View style={styles.summaryRow}>
            <ThemedText style={styles.summaryLabel}>Longest Streak:</ThemedText>
            <ThemedText style={styles.summaryValue}>{mockStats.longestStreak} days</ThemedText>
          </View>
          
          <View style={styles.summaryRow}>
            <ThemedText style={styles.summaryLabel}>Favorite Quest:</ThemedText>
            <ThemedText style={styles.summaryValue}>{mockStats.favoriteChore}</ThemedText>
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
});
