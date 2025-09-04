import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useCompleteChore, useMyChoreInstances } from '../../lib/queries';
import { useAuthStore, useUserStore } from '../../lib/store';

export default function TodaysQuestsScreen() {
  const { userId, isAuthenticated } = useAuthStore();
  const { activeProfile, currentHouseholdId } = useUserStore();
  const [completedChores, setCompletedChores] = useState<Set<string>>(new Set());
  const [animatedValue] = useState(new Animated.Value(1));

  // Queries
  const { data: myChoreInstances = [], isLoading: choresLoading } = useMyChoreInstances(activeProfile?.id);
  const completeChoreInstance = useCompleteChore();

  // Redirect to auth if not authenticated  
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/auth/index' as any);
    }
  }, [isAuthenticated]);

  // Process chore instances into categories
  const processedChores = React.useMemo(() => {
    if (!myChoreInstances) return { personal: [], group: [], weekly: [] };

    const today = new Date().toDateString();
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    
    const personal: any[] = [];
    const group: any[] = [];
    const weekly: any[] = [];

    myChoreInstances.forEach((instance: any) => {
      const instanceDate = new Date(instance.due_date).toDateString();
      const chore = {
        id: instance.id,
        name: instance.chores?.title || 'Untitled Chore',
        description: instance.chores?.description || '',
        points: instance.chores?.point_value || 0,
        completed: instance.status === 'completed' || instance.status === 'approved',
        due_date: instance.due_date,
        type: instance.type || 'personal',
        // Additional chore instance fields
        chore_id: instance.chore_id,
        household_id: instance.household_id,
        assigned_to: instance.assigned_to,
        status: instance.status,
        notes: instance.notes,
        photo_url: instance.photo_url,
        completed_at: instance.completed_at,
        completed_by: instance.completed_by,
        xp_awarded: instance.xp_awarded,
        points_awarded: instance.points_awarded,
        approved_by: instance.approved_by,
        week_identifier: instance.week_identifier,
        generation_batch_id: instance.generation_batch_id,
        assignment_group: instance.assignment_group,
      };

      // Categorize based on due date and type
      if (instanceDate === today) {
        if (instance.type === 'group') {
          group.push({
            ...chore,
            assigned_to: ['You'], // Simplified for now
            completed_by: chore.completed ? ['You'] : [],
            my_part_completed: chore.completed,
          });
        } else {
          personal.push(chore);
        }
      } else if (new Date(instance.due_date) >= startOfWeek) {
        weekly.push(chore);
      }
    });

    return { personal, group, weekly };
  }, [myChoreInstances]);

  // Debug: Log chore instances to verify all fields are present
  React.useEffect(() => {
    console.log('Debug - User ID:', userId);
    console.log('Debug - Active Profile ID:', activeProfile?.id);
    console.log('Debug - Active Profile:', activeProfile);
    
    if (myChoreInstances && myChoreInstances.length > 0) {
      console.log('Fetched chore instances:', myChoreInstances);
      console.log('Sample instance fields:', Object.keys(myChoreInstances[0]));
    } else {
      console.log('No chore instances found for profile ID:', activeProfile?.id);
    }
  }, [myChoreInstances, userId, activeProfile]);

  const playCompletionAnimation = () => {
    Animated.sequence([
      Animated.timing(animatedValue, {
        toValue: 1.2,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleCompleteChore = (instanceId: string, choreData: any) => {
    if (completeChoreInstance.isPending) return;

    completeChoreInstance.mutate(
      { instanceId, notes: undefined, photo_url: undefined },
      {
        onSuccess: () => {
          Alert.alert('Success!', `Chore completed! You earned ${choreData.points || 0} points!`, [
            {
              text: 'Awesome!',
              onPress: () => {
                playCompletionAnimation();
              }
            }
          ]);
        },
        onError: (error: any) => {
          console.error('Error completing chore:', error);
          Alert.alert('Error', 'Failed to complete chore. Please try again.');
        }
      }
    );
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#34C759';
      case 'medium': return '#FF9500';
      case 'hard': return '#FF3B30';
      default: return '#34C759';
    }
  };

  const getDifficultyEmoji = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '⭐';
      case 'medium': return '⭐⭐';
      case 'hard': return '⭐⭐⭐';
      default: return '⭐';
    }
  };

  // If no profile selected, show message to join one
  if (!activeProfile) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.emptyState}>
          <ThemedText style={styles.emptyTitle}>🏰 Join Your Guild!</ThemedText>
          <ThemedText style={styles.emptyText}>
            You need to join or create a household to start your quest adventures!
          </ThemedText>
          <TouchableOpacity 
            style={styles.setupButton}
            onPress={() => router.push('/auth/index' as any)}
          >
            <ThemedText style={styles.setupButtonText}>Set Up Household</ThemedText>
          </TouchableOpacity>
        </View>
      </ThemedView>
    );
  }

  // Calculate progress and completed chores
  const allChores = [...processedChores.personal, ...processedChores.group, ...processedChores.weekly];
  const todaysChores = [...processedChores.personal, ...processedChores.group];
  const myPersonalChores = processedChores.personal.filter((chore: any) => !chore.completed);
  const myGroupChores = processedChores.group.filter((chore: any) => !chore.my_part_completed);
  const myWeeklyChores = processedChores.weekly.filter((chore: any) => !chore.completed);
  
  const completedTodayChores = todaysChores.filter((chore: any) => 
    chore.completed || 
    (chore.type === 'group' && chore.my_part_completed)
  );
  
  const totalPointsToday = completedTodayChores.reduce((sum: number, chore: any) => {
    if (chore.type === 'group' && chore.my_part_completed) {
      return sum + Math.floor(chore.points / (chore.assigned_to?.length || 1)); // Split points for group chores
    }
    return sum + chore.points;
  }, 0);

  // Get current date info
  const today = new Date();
  const todayString = today.toLocaleDateString('en-US', { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric' 
  });
  
  const currentWeekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const currentDayIndex = (today.getDay() + 6) % 7; // Convert Sunday=0 to Monday=0

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header with Today's Date */}
        <View style={styles.header}>
          <ThemedText style={styles.dateHeader}>Today - {todayString}</ThemedText>
          <ThemedText style={styles.greeting}>
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}!
          </ThemedText>
          <ThemedText style={styles.playerName}>{activeProfile.display_name}</ThemedText>
        </View>

        {/* Debug: Show chore instances info */}
        <View style={styles.debugInfo}>
          <ThemedText style={styles.debugText}>Total Chore Instances Loaded: {myChoreInstances?.length || 0}</ThemedText>
          <ThemedText style={styles.debugText}>Personal: {processedChores.personal.length}, Group: {processedChores.group.length}, Weekly: {processedChores.weekly.length}</ThemedText>
          {myChoreInstances && myChoreInstances.length > 0 && (
            <ThemedText style={styles.debugText}>Sample Instance ID: {myChoreInstances[0].id}</ThemedText>
          )}
        </View>

        {/* Loading State */}
        {choresLoading ? (
          <View style={styles.loadingContainer}>
            <ThemedText style={styles.loadingText}>Loading your chores...</ThemedText>
          </View>
        ) : (
          <>
        {/* Daily Progress Card */}
        <Animated.View style={[styles.progressCard, { transform: [{ scale: animatedValue }] }]}>
          <View style={styles.progressHeader}>
            <View>
              <ThemedText style={styles.progressTitle}>Today's Progress</ThemedText>
              <ThemedText style={styles.progressSubtitle}>
                {completedTodayChores.length} of {todaysChores.length} chores completed
              </ThemedText>
            </View>
            <View style={styles.pointsBadge}>
              <ThemedText style={styles.pointsText}>{totalPointsToday} Points</ThemedText>
            </View>
          </View>
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: todaysChores.length > 0 ? `${Math.round((completedTodayChores.length / todaysChores.length) * 100)}%` : '0%' }
                ]} 
              />
            </View>
          </View>
        </Animated.View>

        {/* Section A: Personal Chores (Today) */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Your Personal Chores</ThemedText>
          <ThemedText style={styles.sectionSubtitle}>Just for you - Today</ThemedText>
          {myPersonalChores.length === 0 ? (
            <View style={styles.emptyChores}>
              <ThemedText style={styles.emptyChoresText}>
                All your personal chores are done! Great job!
              </ThemedText>
            </View>
          ) : (
            myPersonalChores.map((chore) => (
              <ChoreCard 
                key={chore.id} 
                chore={chore} 
                onComplete={handleCompleteChore}
                completedChores={completedChores}
              />
            ))
          )}
        </View>

        {/* Section B: Group Chores (Today) */}
        {myGroupChores.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Group Chores</ThemedText>
            <ThemedText style={styles.sectionSubtitle}>Team effort - Today</ThemedText>
            {myGroupChores.map((chore) => (
              <GroupChoreCard 
                key={chore.id} 
                chore={chore} 
                onComplete={handleCompleteChore}
                completedChores={completedChores}
              />
            ))}
          </View>
        )}

        {/* Section C: Weekly Chores */}
        {myWeeklyChores.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>This Week's Chores</ThemedText>
            <View style={styles.weeklyHeader}>
              <ThemedText style={styles.sectionSubtitle}>Complete anytime this week</ThemedText>
              <View style={styles.weekDaysContainer}>
                {currentWeekDays.map((day, index) => (
                  <View 
                    key={day} 
                    style={[
                      styles.weekDay, 
                      index === currentDayIndex && styles.currentWeekDay
                    ]}
                  >
                    <ThemedText 
                      style={[
                        styles.weekDayText,
                        index === currentDayIndex && styles.currentWeekDayText
                      ]}
                    >
                      {day}
                    </ThemedText>
                  </View>
                ))}
              </View>
            </View>
            {myWeeklyChores.map((chore) => (
              chore.type === 'weekly-group' ? (
                <GroupChoreCard 
                  key={chore.id} 
                  chore={chore} 
                  onComplete={handleCompleteChore}
                  completedChores={completedChores}
                />
              ) : (
                <ChoreCard 
                  key={chore.id} 
                  chore={chore} 
                  onComplete={handleCompleteChore}
                  completedChores={completedChores}
                />
              )
            ))}
          </View>
        )}

        {/* Completed Today */}
        {completedTodayChores.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Completed Today</ThemedText>
            {completedTodayChores.map((chore: any) => (
              <View key={chore.id} style={styles.completedChoreCard}>
                <View style={styles.completedChoreInfo}>
                  <ThemedText style={styles.completedChoreName}>{chore.name}</ThemedText>
                  <ThemedText style={styles.completedChoreBy}>
                    {chore.completed_by ? `Completed by ${chore.completed_by}` : 'Completed by you'}
                  </ThemedText>
                </View>
                <View style={styles.completedPoints}>
                  <ThemedText style={styles.completedPointsText}>+{chore.points || 0} Points</ThemedText>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
        </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

// Reusable Chore Card Component
const ChoreCard = ({ chore, onComplete, completedChores }: any) => {
  const getTypeLabel = (chore: any) => {
    if (chore.due_date === 'today') return 'Today';
    if (chore.due_date === 'this week') return 'This Week';
    // Format the actual due date nicely
    if (chore.due_date) {
      return new Date(chore.due_date).toLocaleDateString();
    }
    return chore.due_date;
  };

  return (
    <View style={styles.choreCard}>
      <View style={styles.choreHeader}>
        <View style={styles.choreInfo}>
          <View style={styles.choreNameRow}>
            <ThemedText style={styles.choreName}>{chore.name}</ThemedText>
            {chore.type === 'personal' && <View style={styles.personalBadge}><ThemedText style={styles.personalBadgeText}>Personal</ThemedText></View>}
            {chore.type === 'weekly' && <View style={styles.weeklyBadge}><ThemedText style={styles.weeklyBadgeText}>Weekly</ThemedText></View>}
          </View>
          <ThemedText style={styles.choreDescription}>{chore.description}</ThemedText>
          <ThemedText style={styles.choreDate}>Due: {getTypeLabel(chore)}</ThemedText>
          
          {/* Show chore instance details for debugging */}
          <View style={styles.debugInfo}>
            <ThemedText style={styles.debugText}>Instance ID: {chore.id}</ThemedText>
            <ThemedText style={styles.debugText}>Chore ID: {chore.chore_id}</ThemedText>
            <ThemedText style={styles.debugText}>Status: {chore.status || 'pending'}</ThemedText>
            <ThemedText style={styles.debugText}>Household: {chore.household_id}</ThemedText>
            {chore.week_identifier && (
              <ThemedText style={styles.debugText}>Week: {chore.week_identifier}</ThemedText>
            )}
            {chore.generation_batch_id && (
              <ThemedText style={styles.debugText}>Batch: {chore.generation_batch_id}</ThemedText>
            )}
            {chore.assignment_group && (
              <ThemedText style={styles.debugText}>Group: {chore.assignment_group}</ThemedText>
            )}
          </View>
        </View>
        <View style={styles.choreRewards}>
          <View style={styles.pointsReward}>
            <ThemedText style={styles.pointsRewardText}>{chore.points || 0} Points</ThemedText>
          </View>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.completeButton}
        onPress={() => onComplete(chore.id, chore)}
      >
        <ThemedText style={styles.completeButtonText}>Complete</ThemedText>
      </TouchableOpacity>
    </View>
  );
};

// Group Chore Card Component
const GroupChoreCard = ({ chore, onComplete, completedChores }: any) => {
  const getTypeLabel = (chore: any) => {
    if (chore.due_date === 'today') return 'Today';
    if (chore.due_date === 'this week') return 'This Week';
    return chore.due_date;
  };

  return (
    <View style={styles.choreCard}>
      <View style={styles.choreHeader}>
        <View style={styles.choreInfo}>
          <View style={styles.choreNameRow}>
            <ThemedText style={styles.choreName}>{chore.name}</ThemedText>
            <View style={styles.groupBadge}><ThemedText style={styles.groupBadgeText}>Group</ThemedText></View>
          </View>
          <ThemedText style={styles.choreDescription}>{chore.description}</ThemedText>
          <ThemedText style={styles.choreDate}>{getTypeLabel(chore)}</ThemedText>
        </View>
        <View style={styles.choreRewards}>
          <View style={styles.pointsReward}>
            <ThemedText style={styles.pointsRewardText}>{Math.floor((chore.points || 0) / (chore.assigned_to?.length || 1))} Points</ThemedText>
          </View>
        </View>
      </View>

      {/* Group Status */}
      <View style={styles.groupStatus}>
        <ThemedText style={styles.groupStatusTitle}>Team Progress:</ThemedText>
        <View style={styles.groupMembersContainer}>
          {chore.assigned_to.map((member: string, index: number) => {
            const isCompleted = chore.completed_by.includes(member);
            const isMe = member === 'Alex'; // In real app, check against current user
            return (
              <View key={index} style={styles.groupMember}>
                <View style={[
                  styles.memberAvatar, 
                  isCompleted && styles.memberAvatarCompleted,
                  isMe && styles.memberAvatarMe
                ]}>
                  <ThemedText style={[
                    styles.memberInitial,
                    isCompleted && styles.memberInitialCompleted
                  ]}>
                    {member.charAt(0)}
                  </ThemedText>
                </View>
                <ThemedText style={[
                  styles.memberName,
                  isCompleted && styles.memberNameCompleted
                ]}>
                  {isMe ? 'You' : member}
                </ThemedText>
                {isCompleted && <ThemedText style={styles.checkmark}>Done</ThemedText>}
              </View>
            );
          })}
        </View>
      </View>

      <TouchableOpacity 
        style={styles.completeButton}
        onPress={() => onComplete(chore.id, chore)}
      >
        <ThemedText style={styles.completeButtonText}>Complete My Part</ThemedText>
      </TouchableOpacity>
    </View>
  );
};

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
  },
  dateHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  greeting: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  playerName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  headerSubtext: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  progressCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  progressSubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  pointsBadge: {
    backgroundColor: '#FF9500',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pointsText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarContainer: {
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e9ecef',
    borderRadius: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 16,
  },
  weeklyHeader: {
    marginBottom: 16,
  },
  weekDaysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  weekDay: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentWeekDay: {
    backgroundColor: '#34C759',
  },
  weekDayText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6c757d',
  },
  currentWeekDayText: {
    color: 'white',
  },
  emptyChores: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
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
  emptyChoresText: {
    fontSize: 16,
    color: '#34C759',
    textAlign: 'center',
    fontWeight: '500',
  },
  choreCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  choreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  choreInfo: {
    flex: 1,
    paddingRight: 16,
  },
  choreNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4,
    gap: 8,
  },
  choreName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  choreDescription: {
    fontSize: 14,
    color: '#7f8c8d',
    lineHeight: 20,
    marginBottom: 4,
  },
  choreDate: {
    fontSize: 12,
    color: '#6c757d',
    fontWeight: '500',
  },
  personalBadge: {
    backgroundColor: '#e3f2fd',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  personalBadgeText: {
    fontSize: 10,
    color: '#1976d2',
    fontWeight: '600',
  },
  groupBadge: {
    backgroundColor: '#f3e5f5',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  groupBadgeText: {
    fontSize: 10,
    color: '#7b1fa2',
    fontWeight: '600',
  },
  weeklyBadge: {
    backgroundColor: '#fff3e0',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  weeklyBadgeText: {
    fontSize: 10,
    color: '#f57c00',
    fontWeight: '600',
  },
  choreRewards: {
    alignItems: 'flex-end',
  },
  pointsReward: {
    backgroundColor: '#FF9500',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pointsRewardText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  xpReward: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  xpRewardText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  groupStatus: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  groupStatusTitle: {
    fontSize: 12,
    color: '#6c757d',
    fontWeight: '600',
    marginBottom: 8,
  },
  groupMembersContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  groupMember: {
    alignItems: 'center',
    position: 'relative',
  },
  memberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#dee2e6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  memberAvatarCompleted: {
    backgroundColor: '#34C759',
  },
  memberAvatarMe: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  memberInitial: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6c757d',
  },
  memberInitialCompleted: {
    color: 'white',
  },
  memberName: {
    fontSize: 10,
    color: '#6c757d',
    fontWeight: '500',
  },
  memberNameCompleted: {
    color: '#34C759',
    fontWeight: '600',
  },
  checkmark: {
    position: 'absolute',
    top: -2,
    right: -2,
    fontSize: 10,
    color: '#34C759',
  },
  choreDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8,
  },
  choreTag: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  choreTagText: {
    fontSize: 12,
    color: '#6c757d',
    fontWeight: '500',
  },
  photoTag: {
    backgroundColor: '#fff3cd',
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  photoTagText: {
    color: '#856404',
  },
  completeButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  completeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  completedChoreCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    opacity: 0.8,
  },
  completedChoreInfo: {
    flex: 1,
  },
  completedChoreName: {
    fontSize: 16,
    color: '#6c757d',
    marginBottom: 4,
    textDecorationLine: 'line-through',
  },
  completedChoreBy: {
    fontSize: 12,
    color: '#8e9aaf',
  },
  completedPoints: {
    backgroundColor: '#FF9500',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  completedPointsText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  completedXP: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  completedXPText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  setupButton: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  setupButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  debugInfo: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  debugText: {
    fontSize: 10,
    color: '#6c757d',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
});
