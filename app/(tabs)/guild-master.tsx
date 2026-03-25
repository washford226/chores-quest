import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useCurrentWeekAllChoreInstances, useDeleteChore, useHouseholdChores } from '../../lib/queries';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function GuildMasterScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const queryClient = useQueryClient();
  const router = useRouter();
  
  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundSecondary = useThemeColor('backgroundSecondary');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const textMuted = useThemeColor('textMuted');
  const borderColor = useThemeColor('border');
  const successColor = useThemeColor('success');
  const errorColor = useThemeColor('error');
  const placeholderColor = useThemeColor('textMuted'); // Use muted text for placeholders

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
  
  const [profiles, setProfiles] = useState<any[]>([]);
  const [completedToday, setCompletedToday] = useState<number>(0);
  const [memberWorkloads, setMemberWorkloads] = useState<{ [key: string]: number }>({});

  // Day navigation for assignments
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedDateString, setSelectedDateString] = useState<string>(new Date().toISOString().split('T')[0]);

  // Collapsible sections state
  const [isQuestTemplatesExpanded, setIsQuestTemplatesExpanded] = useState<boolean>(false);
  const [isDailyQuestsExpanded, setIsDailyQuestsExpanded] = useState<boolean>(false);
  const [isWeeklyQuestsExpanded, setIsWeeklyQuestsExpanded] = useState<boolean>(false);

  // Queries for real data
  const { data: householdChores = [], isLoading: choresLoading } = useHouseholdChores(currentHouseholdId);
  
  // Get ALL chore instances for current week (both daily and weekly chores)
  const { data: allWeekChoreInstances = [], isLoading: allWeekInstancesLoading } = useCurrentWeekAllChoreInstances(currentHouseholdId);
  
  // Helper function to get user-friendly date labels
  const getDateLabel = (date: Date): string => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    // Reset hours to compare just dates
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const tomorrowDate = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
    
    if (targetDate.getTime() === todayDate.getTime()) {
      return 'Today';
    } else if (targetDate.getTime() === tomorrowDate.getTime()) {
      return 'Tomorrow';
    } else {
      return targetDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    }
  };

  // Filter chores for the selected date
  const selectedDateChores = allWeekChoreInstances.filter((instance: any) => {
    const instanceDate = new Date(instance.due_date);
    const selectedDateStart = new Date(selectedDate);
    selectedDateStart.setHours(0, 0, 0, 0);
    const selectedDateEnd = new Date(selectedDate);
    selectedDateEnd.setHours(23, 59, 59, 999);
    
    return instanceDate >= selectedDateStart && instanceDate <= selectedDateEnd;
  });
  
  const deleteChoreMutation = useDeleteChore();

  // Utility function to render difficulty stars
  const renderDifficultyStars = (difficulty: number | null | undefined) => {
    const starCount = difficulty ? Math.min(Math.max(difficulty, 1), 5) : 1; // Default to 1 star, max 5
    return '⭐'.repeat(starCount);
  };

  useEffect(() => {
    loadHouseholdProfiles();
    loadTodaysCompletions();
    loadMemberWorkloads();
  }, [currentHouseholdId]);

  // Update selectedDateString when selectedDate changes
  useEffect(() => {
    setSelectedDateString(selectedDate.toISOString().split('T')[0]);
  }, [selectedDate]);

  const loadHouseholdProfiles = async () => {
    if (!currentHouseholdId) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', currentHouseholdId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setProfiles(data || []);
    } catch (error) {
      console.error('Error loading profiles:', error);
    }
  };

  const loadTodaysCompletions = async () => {
    if (!currentHouseholdId) return;

    try {
      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('chore_completions')
        .select('id')
        .eq('household_id', currentHouseholdId)
        .gte('completed_at', `${today}T00:00:00.000Z`)
        .lt('completed_at', `${today}T23:59:59.999Z`);

      if (error) {
        console.error('Error loading today\'s completions (table may not exist yet):', error);
        setCompletedToday(0);
        return;
      }
      
      setCompletedToday(data?.length || 0);
    } catch (error) {
      console.error('Error loading today\'s completions:', error);
      setCompletedToday(0);
    }
  };

  const loadMemberWorkloads = async () => {
    if (!currentHouseholdId) return;

    try {
      const workloadMap: { [key: string]: number } = {};
      
      for (const profile of profiles.filter(p => p.profile_type === 'kid')) {
        const { data: activeChores, error } = await supabase
          .from('chore_instances')
          .select(`
            id,
            chores (
              difficulty,
              point_value
            )
          `)
          .eq('assigned_to', profile.id)
          .eq('status', 'pending')
          .eq('household_id', currentHouseholdId);

        if (!error && activeChores) {
          const totalWorkload = activeChores.reduce((sum, instance) => {
            const choreDifficulty = (instance.chores as any)?.difficulty || 1;
            return sum + choreDifficulty;
          }, 0);
          workloadMap[profile.id] = totalWorkload;
        } else {
          console.error(`Error loading workload for ${profile.display_name} (table may not exist yet):`, error);
          workloadMap[profile.id] = 0;
        }
      }

      setMemberWorkloads(workloadMap);
    } catch (error) {
      console.error('Error loading member workloads:', error);
      // Set all workloads to 0 as fallback
      const fallbackWorkloads: { [key: string]: number } = {};
      profiles.filter(p => p.profile_type === 'kid').forEach(p => {
        fallbackWorkloads[p.id] = 0;
      });
      setMemberWorkloads(fallbackWorkloads);
    }
  };

  const handleDeleteChore = (choreId: string, choreName: string) => {
    Alert.alert(
      'Delete Quest',
      `Are you sure you want to delete "${choreName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              if (!currentHouseholdId) {
                Alert.alert('Error', 'No household selected');
                return;
              }
              
              // Show loading state - the mutation automatically handles loading state
              await deleteChoreMutation.mutateAsync({ 
                choreId, 
                householdId: currentHouseholdId 
              });
              
              // Success feedback
              Alert.alert('Success', 'Quest removed from the guild!');
            } catch (error) {
              console.error('Error deleting chore:', error);
              Alert.alert('Error', 'Failed to delete quest. Please try again.');
            }
          }
        }
      ]
    );
  };

  return (
    <ThemedBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <ThemedView style={[styles.container, { backgroundColor: 'transparent' }]}>
          <ScrollView 
            style={styles.scrollView} 
            contentContainerStyle={{ paddingBottom: 120 }}
            showsVerticalScrollIndicator={false}
            className="flex-1"
          >
        {/* Enhanced Header */}
        <View style={styles.header} className="items-center pt-10 pb-8">
          <View style={styles.headerCard} className="mx-1 p-6 rounded-3xl shadow-lg bg-card">
            <View style={styles.headerContent} className="items-center">
              <ThemedText style={styles.title} className="text-3xl font-bold mb-2 text-center">👑 Guild Master</ThemedText>
              <ThemedText style={styles.subtitle} className="text-base opacity-80 text-center mb-3">
                Command Center for Household Quests
              </ThemedText>
              <ThemedText style={styles.headerStats} className="text-sm font-semibold bg-success/20 px-3 py-1 rounded-full">
                📊 {completedToday} completed today
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Create New Quest Button */}
        <TouchableOpacity 
          style={styles.createButton}
          className="mx-4 mb-6 p-4 rounded-2xl shadow-md bg-primary"
          onPress={() => router.navigate('/(quests)/create' as any)}
        >
          <ThemedText style={styles.createButtonText} className="text-white text-center text-lg font-bold">
            ⚔️ Create New Quest
          </ThemedText>
        </TouchableOpacity>

        {/* Manage Prizes Button */}
        <TouchableOpacity 
          style={styles.createButton}
          className="mx-4 mb-6 p-4 rounded-2xl shadow-md bg-secondary"
          onPress={() => router.navigate('/(rewards)/manage-prizes' as any)}
        >
          <ThemedText style={styles.createButtonText} className="text-white text-center text-lg font-bold">
            🎁 Manage Prizes
          </ThemedText>
        </TouchableOpacity>

        {/* Quest Templates */}
        <View style={styles.questsSection} className="mx-4 mb-6">
          <TouchableOpacity 
            style={styles.sectionHeader}
            onPress={() => setIsQuestTemplatesExpanded(!isQuestTemplatesExpanded)}
          >
            <ThemedText style={styles.sectionTitle} className="text-xl font-bold">🗡️ Quest Templates</ThemedText>
            <ThemedText style={styles.expandIcon}>
              {isQuestTemplatesExpanded ? '▲' : '▼'}
            </ThemedText>
          </TouchableOpacity>
          <ThemedText style={styles.sectionSubtitle} className="text-sm text-gray-600 mb-4">
            Master templates for all quests in your guild
          </ThemedText>
          
          {choresLoading ? (
            <View style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading chores...</ThemedText>
            </View>
          ) : householdChores.length === 0 ? (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>No chores created yet. Create your first chore!</ThemedText>
            </View>
          ) : (
            <>
              {householdChores.slice(0, isQuestTemplatesExpanded ? householdChores.length : 2).map((chore: any) => (
                <View key={chore.id} style={styles.choreCard}>
                  <View style={styles.choreHeader}>
                    <View style={styles.choreInfo}>
                      <ThemedText style={styles.choreName}>{chore.title}</ThemedText>
                      <ThemedText style={styles.choreAssignee}>
                        Recurrence: {chore.chore_type}
                      </ThemedText>
                    </View>
                    <View style={styles.choreXP}>
                      <ThemedText style={styles.xpText}>{chore.point_value} Points</ThemedText>
                    </View>
                  </View>
                  
                  {chore.description && (
                    <ThemedText style={styles.choreDesc}>{chore.description}</ThemedText>
                  )}
                  
                  <View style={styles.choreFooter}>
                    <View style={styles.choreStats}>
                      <ThemedText style={styles.choreFreq}>
                        📅 {chore.chore_type.charAt(0).toUpperCase() + chore.chore_type.slice(1)}
                      </ThemedText>
                      <ThemedText style={styles.choreLastDone}>
                        Created: {new Date(chore.created_at).toLocaleDateString()}
                      </ThemedText>
                    </View>
                    <TouchableOpacity 
                      style={[
                        styles.deleteButton,
                        deleteChoreMutation.isPending && styles.deleteButtonDisabled
                      ]}
                      onPress={() => handleDeleteChore(chore.id, chore.title)}
                      disabled={deleteChoreMutation.isPending}
                    >
                      <ThemedText style={styles.deleteButtonText}>
                        {deleteChoreMutation.isPending ? '⏳' : '🗑️'}
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
              {householdChores.length > 2 && (
                <TouchableOpacity 
                  style={styles.showMoreButton}
                  onPress={() => setIsQuestTemplatesExpanded(!isQuestTemplatesExpanded)}
                >
                  <ThemedText style={styles.showMoreText}>
                    {isQuestTemplatesExpanded 
                      ? `Show Less (${householdChores.length - 2} hidden)` 
                      : `Show All ${householdChores.length} Templates (${householdChores.length - 2} more)`
                    }
                  </ThemedText>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
        {/* Daily Chore Instances */}
        <View style={styles.questsSection}>
          <TouchableOpacity 
            style={styles.sectionHeader}
            onPress={() => setIsDailyQuestsExpanded(!isDailyQuestsExpanded)}
          >
            <ThemedText style={styles.sectionTitle}>📅 Daily Quest Assignments</ThemedText>
            <ThemedText style={styles.expandIcon}>
              {isDailyQuestsExpanded ? '▲' : '▼'}
            </ThemedText>
          </TouchableOpacity>
          
          {/* Day Navigation */}
          <View style={styles.dayNavigation}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dayName, index) => {
              const date = new Date();
              const currentDay = date.getDay();
              const daysFromToday = index - currentDay;
              const targetDate = new Date(date);
              targetDate.setDate(date.getDate() + daysFromToday);
              
              const isSelected = targetDate.toDateString() === selectedDate.toDateString();
              const isToday = targetDate.toDateString() === new Date().toDateString();
              
              return (
                <TouchableOpacity
                  key={dayName}
                  style={[
                    styles.dayButton,
                    isSelected && styles.dayButtonSelected,
                    isToday && styles.dayButtonToday
                  ]}
                  onPress={() => {
                    setSelectedDate(targetDate);
                    setSelectedDateString(targetDate.toISOString().split('T')[0]);
                  }}
                >
                  <ThemedText style={[
                    styles.dayButtonText,
                    isSelected && styles.dayButtonTextSelected,
                    isToday && styles.dayButtonTextToday
                  ]}>
                    {dayName.slice(0, 3)}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </View>
          
          <ThemedText style={styles.sectionSubtitle}>
            Quest assignments for {selectedDate.toLocaleDateString('en-US', { 
              weekday: 'long', 
              month: 'short', 
              day: 'numeric' 
            })}
          </ThemedText>
          
          {allWeekInstancesLoading ? (
            <View style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading assignments...</ThemedText>
            </View>
          ) : selectedDateChores.length === 0 ? (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>No chores assigned for this day.</ThemedText>
            </View>
          ) : (
            <>
              {selectedDateChores.slice(0, isDailyQuestsExpanded ? selectedDateChores.length : 2).map((instance: any) => (
                <View key={instance.id} style={styles.choreInstanceCard}>
                  <View style={styles.choreHeader}>
                    <View style={styles.choreInfo}>
                      <View style={styles.choreNameRow}>
                        <ThemedText style={styles.choreName}>
                          {instance.chores?.title || 'Untitled Chore'}
                        </ThemedText>
                        <View style={[
                          styles.statusBadge,
                          instance.status === 'completed' ? styles.statusCompleted :
                          instance.status === 'pending' ? styles.statusPending :
                          styles.statusOverdue
                        ]}>
                          <ThemedText style={
                            instance.status === 'pending' ? styles.statusTextPending :
                            instance.status === 'completed' ? styles.statusTextCompleted :
                            styles.statusText
                          }>
                            {instance.status.charAt(0).toUpperCase() + instance.status.slice(1)}
                          </ThemedText>
                        </View>
                      </View>
                      
                      <View style={styles.assignmentInfo}>
                        <ThemedText style={styles.assigneeText}>
                          👤 Assigned to: {instance.assigned_to_profile?.display_name || 'Unknown'}
                        </ThemedText>
                        {instance.status === 'completed' && instance.completed_by_profile && (
                          <ThemedText style={styles.completedByText}>
                            ✅ Completed by: {instance.completed_by_profile.display_name}
                          </ThemedText>
                        )}
                      </View>

                      {instance.chores?.description && (
                        <ThemedText style={styles.choreDescription}>
                          {instance.chores.description}
                        </ThemedText>
                      )}
                      
                      <View style={styles.choreDetails}>
                        <ThemedText style={styles.choreType}>
                          📅 Daily (Due: {new Date(instance.due_date).toLocaleDateString()})
                        </ThemedText>
                        {instance.chores?.assignment_strategy === 'all' && (
                          <ThemedText style={styles.groupIndicator}>
                            👥 Group Chore
                          </ThemedText>
                        )}
                        <ThemedText style={styles.chorePoints}>
                          ⭐ {instance.chores?.point_value || 0} points
                        </ThemedText>
                        <ThemedText style={styles.choreDifficulty}>
                          Difficulty: {renderDifficultyStars(instance.chores?.difficulty)}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
              {selectedDateChores.length > 2 && (
                <TouchableOpacity 
                  style={styles.showMoreButton}
                  onPress={() => setIsDailyQuestsExpanded(!isDailyQuestsExpanded)}
                >
                  <ThemedText style={styles.showMoreText}>
                    {isDailyQuestsExpanded 
                      ? `Show Less (${selectedDateChores.length - 2} hidden)` 
                      : `Show All ${selectedDateChores.length} Daily Quests (${selectedDateChores.length - 2} more)`
                    }
                  </ThemedText>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        {/* Weekly Quest Assignments */}
        <View style={styles.questsSection}>
          <TouchableOpacity 
            style={styles.sectionHeader}
            onPress={() => setIsWeeklyQuestsExpanded(!isWeeklyQuestsExpanded)}
          >
            <ThemedText style={styles.sectionTitle}>🗓️ Weekly Quest Assignments</ThemedText>
            <ThemedText style={styles.expandIcon}>
              {isWeeklyQuestsExpanded ? '▲' : '▼'}
            </ThemedText>
          </TouchableOpacity>
          <ThemedText style={styles.sectionSubtitle}>
            Weekly quests that span the entire week
          </ThemedText>
          
          {allWeekInstancesLoading ? (
            <View style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading weekly assignments...</ThemedText>
            </View>
          ) : allWeekChoreInstances.filter((instance: any) => instance.chores?.chore_type === 'weekly').length === 0 ? (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>No weekly quests assigned for this week.</ThemedText>
            </View>
          ) : (
            <>
              {allWeekChoreInstances
                .filter((instance: any) => instance.chores?.chore_type === 'weekly')
                .slice(0, isWeeklyQuestsExpanded ? 
                  allWeekChoreInstances.filter((instance: any) => instance.chores?.chore_type === 'weekly').length : 2)
                .map((instance: any) => (
                  <View key={instance.id} style={styles.choreInstanceCard}>
                    <View style={styles.choreHeader}>
                      <View style={styles.choreInfo}>
                        <View style={styles.choreNameRow}>
                          <ThemedText style={styles.choreName}>
                            {instance.chores?.title || 'Untitled Chore'}
                          </ThemedText>
                          <View style={[
                            styles.statusBadge,
                            instance.status === 'completed' ? styles.statusCompleted :
                            instance.status === 'pending' ? styles.statusPending :
                            styles.statusOverdue
                          ]}>
                            <ThemedText style={
                              instance.status === 'pending' ? styles.statusTextPending :
                              instance.status === 'completed' ? styles.statusTextCompleted :
                              styles.statusText
                            }>
                              {instance.status.charAt(0).toUpperCase() + instance.status.slice(1)}
                            </ThemedText>
                          </View>
                        </View>
                        
                        <View style={styles.assignmentInfo}>
                          <ThemedText style={styles.assigneeText}>
                            👤 Assigned to: {instance.assigned_to_profile?.display_name || 'Unknown'}
                          </ThemedText>
                          {instance.status === 'completed' && instance.completed_by_profile && (
                            <ThemedText style={styles.completedByText}>
                              ✅ Completed by: {instance.completed_by_profile.display_name}
                            </ThemedText>
                          )}
                        </View>

                        {instance.chores?.description && (
                          <ThemedText style={styles.choreDescription}>
                            {instance.chores.description}
                          </ThemedText>
                        )}
                        
                        <View style={styles.choreDetails}>
                          <ThemedText style={styles.choreType}>
                            📅 Weekly (Due: {new Date(instance.due_date).toLocaleDateString()})
                          </ThemedText>
                          {instance.chores?.assignment_strategy === 'all' && (
                            <ThemedText style={styles.groupIndicator}>
                              👥 Group Chore
                            </ThemedText>
                          )}
                          <ThemedText style={styles.chorePoints}>
                            ⭐ {instance.chores?.point_value || 0} points
                          </ThemedText>
                          <ThemedText style={styles.choreDifficulty}>
                            Difficulty: {renderDifficultyStars(instance.chores?.difficulty)}
                          </ThemedText>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              {allWeekChoreInstances.filter((instance: any) => instance.chores?.chore_type === 'weekly').length > 2 && (
                <TouchableOpacity 
                  style={styles.showMoreButton}
                  onPress={() => setIsWeeklyQuestsExpanded(!isWeeklyQuestsExpanded)}
                >
                  <ThemedText style={styles.showMoreText}>
                    {isWeeklyQuestsExpanded 
                      ? `Show Less (${allWeekChoreInstances.filter((instance: any) => instance.chores?.chore_type === 'weekly').length - 2} hidden)` 
                      : `Show All ${allWeekChoreInstances.filter((instance: any) => instance.chores?.chore_type === 'weekly').length} Weekly Quests (${allWeekChoreInstances.filter((instance: any) => instance.chores?.chore_type === 'weekly').length - 2} more)`
                    }
                  </ThemedText>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        {/* Household Overview */}
        <View style={styles.overviewSection} className="mx-4 mb-32 mt-6">
          <ThemedText style={styles.sectionTitle} className="text-xl font-bold mb-4">🏰 Guild Overview</ThemedText>
          
          <View style={styles.overviewCard} className="bg-card rounded-2xl p-5 shadow-lg">
            <View style={styles.overviewRow} className="flex-row justify-between items-center py-4 border-b border-gray-100">
              <ThemedText style={styles.overviewLabel} className="text-base text-gray-600">Total Active Chores:</ThemedText>
              <ThemedText style={styles.overviewValue} className="text-base font-bold text-primary">{householdChores.length}</ThemedText>
            </View>
            <View style={styles.overviewRow} className="flex-row justify-between items-center py-4 border-b border-gray-100">
              <ThemedText style={styles.overviewLabel} className="text-base text-gray-600">Guild Members:</ThemedText>
              <ThemedText style={styles.overviewValue} className="text-base font-bold text-primary">{profiles.length}</ThemedText>
            </View>
            <View style={styles.overviewRow} className="flex-row justify-between items-center py-4">
              <ThemedText style={styles.overviewLabel} className="text-base text-gray-600">Completed Today:</ThemedText>
              <ThemedText style={styles.overviewValue} className="text-base font-bold text-success">{completedToday}</ThemedText>
            </View>
          </View>
        </View>
        </ScrollView>
      </ThemedView>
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
  headerCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 4,
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  headerContent: {
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textColor,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  headerStats: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  createButton: {
    backgroundColor: colors.successColor,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginBottom: 24,
    marginHorizontal: 4,
    shadowColor: colors.successColor,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  createButtonActive: {
    backgroundColor: colors.errorColor,
    shadowColor: colors.errorColor,
  },
  createButtonText: {
    color: 'white', // Keep white text on success color button
    fontSize: 16,
    fontWeight: '600',
  },
  createForm: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    marginHorizontal: 4,
    shadowColor: colors.textColor, // Use text color for shadow
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 20,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderColor,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.backgroundSecondary,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  memberSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  memberButton: {
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.borderColor,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  memberButtonSelected: {
    backgroundColor: colors.successColor,
    borderColor: colors.successColor,
  },
  memberButtonText: {
    fontSize: 14,
    color: colors.textColor,
  },
  memberButtonTextSelected: {
    color: 'white',
  },
  frequencySelector: {
    flexDirection: 'row',
    gap: 12,
  },
  frequencyButton: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.borderColor,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  frequencyButtonSelected: {
    backgroundColor: colors.successColor,
    borderColor: colors.successColor,
  },
  frequencyButtonText: {
    fontSize: 16,
    color: colors.textColor,
  },
  frequencyButtonTextSelected: {
    color: 'white',
  },
  submitButton: {
    backgroundColor: colors.successColor,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  questsSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  expandIcon: {
    fontSize: 18,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  showMoreButton: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  showMoreText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  choreCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  choreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  choreInfo: {
    flex: 1,
  },
  choreName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 4,
  },
  choreNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  choreDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  choreAssignee: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  choreXP: {
    backgroundColor: colors.successColor,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  xpText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  choreDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  choreFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  choreStats: {
    flex: 1,
  },
  choreFreq: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  choreLastDone: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  deleteButton: {
    padding: 8,
  },
  deleteButtonDisabled: {
    opacity: 0.5,
  },
  deleteButtonText: {
    fontSize: 18,
  },
  overviewSection: {
    marginBottom: 120,
    marginTop: 20,
  },
  overviewCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderColor,
  },
  overviewLabel: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  overviewValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textColor,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  // Enhanced form styles
  difficultySelector: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyButton: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.borderColor,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  difficultyButtonSelected: {
    backgroundColor: colors.successColor,
    borderColor: colors.successColor,
  },
  difficultyText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 2,
  },
  difficultyTextSelected: {
    color: 'white',
  },
  difficultySubtext: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  questTypeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  questTypeButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 8,
    padding: 12,
    minWidth: '45%',
    alignItems: 'center',
  },
  questTypeButtonSelected: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  questTypeIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  questTypeText: {
    fontSize: 14,
    color: colors.textColor,
    fontWeight: '500',
  },
  questTypeTextSelected: {
    color: 'white',
  },
  weekdaySelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  weekdayButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 8,
    padding: 8,
    minWidth: 40,
    alignItems: 'center',
  },
  weekdayButtonSelected: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  weekdayText: {
    fontSize: 12,
    color: colors.textColor,
    fontWeight: '500',
  },
  weekdayTextSelected: {
    color: 'white',
  },
  inputHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  assignmentTypeSelector: {
    gap: 8,
  },
  assignmentTypeButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 8,
    padding: 16,
  },
  assignmentTypeButtonSelected: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  assignmentTypeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 4,
  },
  assignmentTypeLabelSelected: {
    color: 'white',
  },
  assignmentTypeDesc: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  assignmentTypeDescSelected: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggle: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  toggleActive: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  toggleText: {
    fontSize: 14,
    color: colors.textColor,
    fontWeight: '500',
  },
  toggleTextActive: {
    color: 'white',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  memberButtonContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  workloadIndicator: {
    marginLeft: 8,
  },
  workloadText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  workloadTextSelected: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  smartAssignmentPreview: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  smartAssignmentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 4,
  },
  smartAssignmentText: {
    fontSize: 14,
    color: '#34C759',
    fontWeight: '500',
  },
  smartAssignmentWorkload: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  // New styles for enhanced quest creation
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  weeklyFrequencySelector: {
    marginTop: 8,
  },
  weekSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  weekButton: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    margin: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    minWidth: 80,
    alignItems: 'center',
  },
  weekButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  weekText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textColor,
  },
  weekTextSelected: {
    color: 'white',
  },
  monthlyTimingSelector: {
    marginTop: 8,
  },
  timingButton: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    marginVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  timingButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  timingText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textColor,
    marginBottom: 2,
  },
  timingTextSelected: {
    color: 'white',
  },
  timingDesc: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  dayTypeSelector: {
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 16,
  },
  dayTypeButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    alignItems: 'center',
  },
  dayTypeButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  dayTypeText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textColor,
  },
  dayTypeTextSelected: {
    color: 'white',
  },
  sectionSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textColor,
    marginBottom: 12,
  },
  choreInstanceCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  statusCompleted: {
    backgroundColor: colors.successColor,
  },
  statusPending: {
    backgroundColor: colors.successColor,
  },
  statusOverdue: {
    backgroundColor: '#f8d7da',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statusTextPending: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    color: 'white',
  },
  statusTextCompleted: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    color: 'white',
  },
  assignmentInfo: {
    marginBottom: 8,
  },
  assigneeText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textColor,
  },
  completedByText: {
    fontSize: 12,
    color: '#28a745',
    marginTop: 4,
  },
  completedAtText: {
    fontSize: 12,
    color: '#6c757d',
    marginTop: 2,
  },
  choreDetails: {
    marginTop: 8,
  },
  choreType: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textColor,
  },
  groupIndicator: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF6B6B',
    marginTop: 2,
  },
  chorePoints: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 2,
  },
  choreDifficulty: {
    fontSize: 12,
    color: '#f39c12',
    fontWeight: '500',
    marginTop: 2,
  },
  pointsAwarded: {
    fontSize: 12,
    color: '#28a745',
    fontWeight: '600',
    marginTop: 2,
  },
  debugInfo: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 4,
  },
  debugText: {
    fontSize: 10,
    color: '#6c757d',
    fontFamily: 'monospace',
  },
  dayNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  dayButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
    borderRadius: 22, // Make it circular
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e1e5e9',
  },
  dayButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  dayButtonToday: {
    backgroundColor: '#fff3cd',
    borderColor: '#ffc107',
  },
  dayButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textColor,
    textAlign: 'center',
  },
  dayButtonTextSelected: {
    color: 'white',
  },
  dayButtonTextToday: {
    color: '#856404',
  },
  dateGroup: {
    marginBottom: 20,
  },
  dateGroupHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textColor,
    marginBottom: 12,
    paddingLeft: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderColor,
  },
});
