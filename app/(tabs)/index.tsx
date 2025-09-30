import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCompleteChore, useMyChoreInstances } from '../../lib/queries';
import { useAuthStore, useUserStore } from '../../lib/store';

export default function TodaysChoresScreen() {
  const { userId, isAuthenticated } = useAuthStore();
  const { activeProfile, currentHouseholdId } = useUserStore();
  const [completedChores, setCompletedChores] = useState<Set<string>>(new Set());
  const [animatedValue] = useState(new Animated.Value(1));

  // Theme colors - using the same pattern as stats.tsx
  const primaryColor = useThemeColor({}, 'tint');
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const textSecondary = useThemeColor({}, 'tabIconDefault');
  const cardBackground = useThemeColor({}, 'background');
  const successColor = '#22C55E';
  const xpGoldColor = '#F59E0B';
  const questBlueColor = '#3B82F6';

  // Queries
  const { data: myChoreInstances = [], isLoading: choresLoading } = useMyChoreInstances(activeProfile?.id);
  const completeChoreInstance = useCompleteChore();

  // Redirect to auth if not authenticated  
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/auth/index' as any);
    }
  }, [isAuthenticated]);

  // Create dynamic styles - following stats.tsx pattern
  const styles = createStyles({
    primaryColor,
    backgroundColor,
    cardBackground,
    textColor,
    textSecondary,
    successColor,
    xpGoldColor,
    questBlueColor,
  });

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
        weight: instance.chores?.weight || 1,
        completed: instance.status === 'completed' || instance.status === 'approved',
        due_date: instance.due_date,
        type: instance.type || 'personal',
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

  // Utility function to render difficulty stars
  const renderDifficultyStars = (weight: number) => {
    const starCount = Math.min(Math.max(weight, 1), 5);
    return '⭐'.repeat(starCount);
  };

  // Get stats for progress display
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

  const progressPercentage = todaysChores.length > 0 ? (completedTodayChores.length / todaysChores.length) * 100 : 0;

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

  // If no profile selected, show message to join one
  if (!activeProfile) {
    return (
      <ThemedBackground overlay={true} overlayOpacity={0.1}>
        <SafeAreaView style={styles.container}>
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyStateIcon}>🏰</ThemedText>
            <ThemedText style={styles.emptyTitle}>Join Your Guild!</ThemedText>
            <ThemedText style={styles.emptyText}>
              You need to join a household to start your quest! Ask your Guild Master to invite you.
            </ThemedText>
            <TouchableOpacity 
              style={[styles.createGuildButton, { backgroundColor: primaryColor }]}
              onPress={() => router.push('/guild-master' as any)}
            >
              <ThemedText style={styles.createGuildButtonText}>Create Guild</ThemedText>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </ThemedBackground>
    );
  }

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
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={styles.container}>
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Section */}
          <Animated.View style={[styles.header, { transform: [{ scale: animatedValue }] }]}>
            <ThemedView style={styles.headerCard}>
              <View style={styles.headerContent}>
                <ThemedText style={styles.dateHeader}>
                  {todayString}
                </ThemedText>
                <ThemedText style={styles.greeting}>
                  Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}!
                </ThemedText>
                <ThemedText style={[styles.playerName, { color: primaryColor }]}>
                  {activeProfile?.display_name || 'Adventurer'}
                </ThemedText>
                <ThemedText style={styles.headerSubtext}>Ready for today's epic quests?</ThemedText>
              </View>
            </ThemedView>
          </Animated.View>

          {/* Loading State */}
          {choresLoading && (
            <ThemedView style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading your quests...</ThemedText>
            </ThemedView>
          )}

          {!choresLoading && (
            <>
              {/* Progress Card */}
              <ThemedView style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <ThemedText style={styles.progressTitle}>Today's Progress</ThemedText>
                  <View style={styles.progressStats}>
                    <View style={styles.statItem}>
                      <ThemedText style={[styles.statNumber, { color: successColor }]}>
                        {completedTodayChores.length}/{todaysChores.length}
                      </ThemedText>
                      <ThemedText style={styles.statLabel}>Quests</ThemedText>
                    </View>
                    <View style={styles.statItem}>
                      <ThemedText style={[styles.statNumber, { color: xpGoldColor }]}>
                        {totalPointsToday}
                      </ThemedText>
                      <ThemedText style={styles.statLabel}>Points</ThemedText>
                    </View>
                  </View>
                </View>
                
                {/* Progress Bar */}
                <View style={styles.progressBarContainer}>
                  <View 
                    style={[
                      styles.progressBar, 
                      { 
                        backgroundColor: progressPercentage === 100 ? successColor : primaryColor,
                        width: `${progressPercentage}%` 
                      }
                    ]} 
                  />
                </View>
                
                {/* Status Text */}
                <ThemedText style={styles.progressStatus}>
                  {progressPercentage === 100 
                    ? "🎉 All quests complete! You're a true champion!" 
                    : `${todaysChores.length - completedTodayChores.length} quests remaining - you've got this!`}
                </ThemedText>
              </ThemedView>

              {/* Personal Chores Section */}
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>🎯 Your Personal Chores</ThemedText>
                <ThemedText style={styles.sectionSubtitle}>Solo quests - Today</ThemedText>
                {myPersonalChores.length === 0 ? (
                  <ThemedView style={styles.emptyChores}>
                    <ThemedText style={styles.emptyChoresText}>
                      All your personal chores are done! Great job!
                    </ThemedText>
                  </ThemedView>
                ) : (
                  myPersonalChores.map((chore: any) => (
                    <ChoreCard 
                      key={chore.id} 
                      chore={chore} 
                      onComplete={handleCompleteChore}
                      renderDifficultyStars={renderDifficultyStars}
                      styles={styles}
                      completedChores={completedChores}
                    />
                  ))
                )}
              </View>

              {/* Group Chores Section */}
              {myGroupChores.length > 0 && (
                <View style={styles.section}>
                  <ThemedText style={styles.sectionTitle}>🤝 Group Chores</ThemedText>
                  <ThemedText style={styles.sectionSubtitle}>Team quests - Today</ThemedText>
                  {myGroupChores.map((chore: any) => (
                    <GroupChoreCard 
                      key={chore.id} 
                      chore={chore} 
                      onComplete={handleCompleteChore}
                      renderDifficultyStars={renderDifficultyStars}
                      styles={styles}
                      completedChores={completedChores}
                    />
                  ))}
                </View>
              )}

              {/* Weekly Chores Section */}
              {myWeeklyChores.length > 0 && (
                <View style={styles.section}>
                  <ThemedText style={styles.sectionTitle}>📅 Weekly Chores</ThemedText>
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
                  {myWeeklyChores.map((chore: any) => (
                    chore.type === 'weekly-group' ? (
                      <GroupChoreCard 
                        key={chore.id} 
                        chore={chore} 
                        onComplete={handleCompleteChore}
                        renderDifficultyStars={renderDifficultyStars}
                        styles={styles}
                        completedChores={completedChores}
                      />
                    ) : (
                      <ChoreCard 
                        key={chore.id} 
                        chore={chore} 
                        onComplete={handleCompleteChore}
                        renderDifficultyStars={renderDifficultyStars}
                        styles={styles}
                        completedChores={completedChores}
                      />
                    )
                  ))}
                </View>
              )}

              {/* Completed Today */}
              {completedTodayChores.length > 0 && (
                <View style={styles.section}>
                  <ThemedText style={styles.sectionTitle}>✅ Completed Today</ThemedText>
                  {completedTodayChores.map((chore: any) => (
                    <ThemedView key={chore.id} style={styles.completedChoreCard}>
                      <View style={styles.completedChoreInfo}>
                        <ThemedText style={styles.completedChoreName}>{chore.name}</ThemedText>
                        <ThemedText style={styles.completedChoreBy}>
                          {chore.completed_by ? `Completed by ${chore.completed_by}` : 'Completed by you'}
                        </ThemedText>
                      </View>
                      <View style={[styles.completedPoints, { backgroundColor: xpGoldColor }]}>
                        <ThemedText style={styles.completedPointsText}>+{chore.points || 0}</ThemedText>
                      </View>
                    </ThemedView>
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

// Individual Chore Card Component
const ChoreCard = ({ chore, onComplete, renderDifficultyStars, styles, completedChores }: any) => {
  const isCompleted = chore.completed || completedChores.has(chore.id);
  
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
    <ThemedView style={styles.choreCard}>
      <View style={styles.choreHeader}>
        <View style={styles.choreInfo}>
          <View style={styles.choreNameRow}>
            <ThemedText style={styles.choreName}>{chore.name}</ThemedText>
            {chore.type === 'personal' && (
              <View style={styles.personalBadge}>
                <ThemedText style={styles.personalBadgeText}>Personal</ThemedText>
              </View>
            )}
            {chore.type === 'weekly' && (
              <View style={styles.weeklyBadge}>
                <ThemedText style={styles.weeklyBadgeText}>Weekly</ThemedText>
              </View>
            )}
          </View>
          {chore.description && (
            <ThemedText style={styles.choreDescription}>{chore.description}</ThemedText>
          )}
          <ThemedText style={styles.choreDate}>Due: {getTypeLabel(chore)}</ThemedText>
          <View style={styles.choreDetails}>
            <ThemedText style={styles.choreStars}>{renderDifficultyStars(chore.weight)}</ThemedText>
            <ThemedText style={styles.chorePoints}>+{chore.points} points</ThemedText>
          </View>
        </View>
        <View style={styles.choreRewards}>
          <View style={styles.pointsReward}>
            <ThemedText style={styles.pointsRewardText}>{chore.points || 0} Points</ThemedText>
          </View>
        </View>
      </View>

      <TouchableOpacity 
        style={[
          styles.completeButton,
          { backgroundColor: isCompleted ? styles.successColor : styles.primaryColor }
        ]}
        onPress={() => !isCompleted && onComplete(chore.id, chore)}
        disabled={isCompleted}
      >
        <ThemedText style={styles.completeButtonText}>
          {isCompleted ? '✅ Complete' : '⚔️ Start Quest'}
        </ThemedText>
      </TouchableOpacity>
    </ThemedView>
  );
};

// Group Chore Card Component
const GroupChoreCard = ({ chore, onComplete, renderDifficultyStars, styles, completedChores }: any) => {
  const isCompleted = chore.completed || chore.my_part_completed || completedChores.has(chore.id);
  
  const getTypeLabel = (chore: any) => {
    if (chore.due_date === 'today') return 'Today';
    if (chore.due_date === 'this week') return 'This Week';
    return chore.due_date;
  };
  
  return (
    <ThemedView style={styles.choreCard}>
      <View style={styles.choreHeader}>
        <View style={styles.choreInfo}>
          <View style={styles.choreNameRow}>
            <ThemedText style={styles.choreName}>{chore.name}</ThemedText>
            <View style={styles.groupBadge}>
              <ThemedText style={styles.groupBadgeText}>Group</ThemedText>
            </View>
          </View>
          {chore.description && (
            <ThemedText style={styles.choreDescription}>{chore.description}</ThemedText>
          )}
          <ThemedText style={styles.choreDate}>{getTypeLabel(chore)}</ThemedText>
          <View style={styles.choreDetails}>
            <ThemedText style={styles.choreStars}>{renderDifficultyStars(chore.weight)}</ThemedText>
            <ThemedText style={styles.chorePoints}>+{Math.floor((chore.points || 0) / (chore.assigned_to?.length || 1))} points</ThemedText>
          </View>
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
          {chore.assigned_to?.map((member: string, index: number) => {
            const memberIsCompleted = chore.completed_by?.includes(member);
            const isMe = member === 'You'; // In real app, check against current user
            return (
              <View key={index} style={styles.groupMember}>
                <View style={[
                  styles.memberAvatar, 
                  memberIsCompleted && styles.memberAvatarCompleted,
                  isMe && styles.memberAvatarMe
                ]}>
                  <ThemedText style={[
                    styles.memberInitial,
                    memberIsCompleted && styles.memberInitialCompleted
                  ]}>
                    {member.charAt(0)}
                  </ThemedText>
                </View>
                <ThemedText style={[
                  styles.memberName,
                  memberIsCompleted && styles.memberNameCompleted
                ]}>
                  {isMe ? 'You' : member}
                </ThemedText>
                {memberIsCompleted && <ThemedText style={styles.checkmark}>Done</ThemedText>}
              </View>
            );
          })}
        </View>
      </View>

      <TouchableOpacity 
        style={[
          styles.completeButton,
          { backgroundColor: isCompleted ? styles.successColor : styles.questBlueColor }
        ]}
        onPress={() => !isCompleted && onComplete(chore.id, chore)}
        disabled={isCompleted}
      >
        <ThemedText style={styles.completeButtonText}>
          {isCompleted ? '✅ Your Part Complete' : '🤝 Complete Your Part'}
        </ThemedText>
      </TouchableOpacity>
    </ThemedView>
  );
};

// Dynamic styles that use theme colors - following stats.tsx pattern
const createStyles = (colors: {
  primaryColor: string;
  backgroundColor: string;
  cardBackground: string;
  textColor: string;
  textSecondary: string;
  successColor: string;
  xpGoldColor: string;
  questBlueColor: string;
}) => {
  return {
    container: {
      flex: 1,
    } as const,
    scrollView: {
      flex: 1,
      paddingHorizontal: 16,
    } as const,
    
    // Header Styles
    header: {
      paddingTop: 20,
      paddingBottom: 20,
    } as const,
    headerCard: {
      borderRadius: 20,
      padding: 20,
      marginHorizontal: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 5,
    } as const,
    headerContent: {
      alignItems: 'center' as const,
    },
    dateHeader: {
      fontSize: 18,
      fontWeight: '600' as const,
      color: colors.textColor,
      marginBottom: 8,
      textAlign: 'center' as const,
    },
    greeting: {
      fontSize: 16,
      color: colors.textSecondary,
      marginBottom: 4,
      textAlign: 'center' as const,
    },
    playerName: {
      fontSize: 24,
      fontWeight: 'bold' as const,
      marginBottom: 6,
      textAlign: 'center' as const,
    },
    headerSubtext: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center' as const,
      fontStyle: 'italic' as const,
    },

    // Progress Card Styles
    progressCard: {
      borderRadius: 16,
      padding: 16,
      marginBottom: 24,
      marginHorizontal: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 3,
    } as const,
    progressHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      marginBottom: 16,
    },
    progressTitle: {
      fontSize: 18,
      fontWeight: 'bold' as const,
      color: colors.textColor,
    },
    progressStats: {
      flexDirection: 'row' as const,
      gap: 20,
    },
    statItem: {
      alignItems: 'center' as const,
    },
    statNumber: {
      fontSize: 20,
      fontWeight: 'bold' as const,
    },
    statLabel: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    progressBarContainer: {
      height: 8,
      borderRadius: 4,
      marginBottom: 12,
      overflow: 'hidden' as const,
      backgroundColor: colors.textSecondary + '20',
    },
    progressBar: {
      height: '100%' as const,
      borderRadius: 4,
    },
    progressStatus: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center' as const,
    },

    // Section Styles
    section: {
      marginBottom: 24,
    } as const,
    sectionTitle: {
      fontSize: 22,
      fontWeight: 'bold' as const,
      color: colors.textColor,
      marginBottom: 4,
    },
    sectionSubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: 16,
    },

    // Chore Card Styles
    choreCard: {
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      marginHorizontal: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 3,
    } as const,
    choreHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'flex-start' as const,
      marginBottom: 12,
    },
    choreInfo: {
      flex: 1,
      paddingRight: 16,
    } as const,
    choreNameRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      flexWrap: 'wrap' as const,
      marginBottom: 4,
      gap: 8,
    },
    choreName: {
      fontSize: 18,
      fontWeight: 'bold' as const,
      color: colors.textColor,
      marginBottom: 4,
    },
    choreDescription: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
      marginBottom: 4,
    },
    choreDate: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: '500' as const,
      marginBottom: 8,
    },
    choreDetails: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
    },
    choreStars: {
      fontSize: 16,
      color: colors.textSecondary,
    },
    chorePoints: {
      fontSize: 14,
      fontWeight: 'bold' as const,
      color: colors.xpGoldColor,
    },
    personalBadge: {
      backgroundColor: '#e3f2fd',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
    } as const,
    personalBadgeText: {
      fontSize: 10,
      color: '#1976d2',
      fontWeight: '600' as const,
    },
    groupBadge: {
      backgroundColor: '#f3e5f5',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
    } as const,
    groupBadgeText: {
      fontSize: 10,
      color: '#7b1fa2',
      fontWeight: '600' as const,
    },
    weeklyBadge: {
      backgroundColor: '#fff3e0',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
    } as const,
    weeklyBadgeText: {
      fontSize: 10,
      color: '#f57c00',
      fontWeight: '600' as const,
    },
    choreRewards: {
      alignItems: 'flex-end' as const,
    },
    pointsReward: {
      backgroundColor: colors.xpGoldColor,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 6,
    } as const,
    pointsRewardText: {
      color: 'white',
      fontSize: 12,
      fontWeight: '600' as const,
    },
    completeButton: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 12,
      alignItems: 'center' as const,
    },
    completeButtonText: {
      fontSize: 16,
      fontWeight: 'bold' as const,
      color: 'white',
    },

    // Group Status Styles
    groupStatus: {
      backgroundColor: colors.textSecondary + '10',
      borderRadius: 12,
      padding: 12,
      marginBottom: 12,
    } as const,
    groupStatusTitle: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: '600' as const,
      marginBottom: 8,
    },
    groupMembersContainer: {
      flexDirection: 'row' as const,
      gap: 12,
    },
    groupMember: {
      alignItems: 'center' as const,
      position: 'relative' as const,
    },
    memberAvatar: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.textSecondary + '30',
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      marginBottom: 4,
    },
    memberAvatarCompleted: {
      backgroundColor: colors.successColor,
    } as const,
    memberAvatarMe: {
      borderWidth: 2,
      borderColor: colors.primaryColor,
    } as const,
    memberInitial: {
      fontSize: 12,
      fontWeight: '600' as const,
      color: colors.textSecondary,
    },
    memberInitialCompleted: {
      color: 'white',
    } as const,
    memberName: {
      fontSize: 10,
      color: colors.textSecondary,
      fontWeight: '500' as const,
    },
    memberNameCompleted: {
      color: colors.successColor,
      fontWeight: '600' as const,
    },
    checkmark: {
      position: 'absolute' as const,
      top: -2,
      right: -2,
      fontSize: 10,
      color: colors.successColor,
    } as const,

    // Completed Chore Styles
    completedChoreCard: {
      borderRadius: 12,
      padding: 16,
      marginBottom: 8,
      marginHorizontal: 4,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 2,
    },
    completedChoreInfo: {
      flex: 1,
    } as const,
    completedChoreName: {
      fontSize: 16,
      fontWeight: 'bold' as const,
      color: colors.textColor,
    },
    completedChoreBy: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    completedPoints: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    } as const,
    completedPointsText: {
      fontSize: 14,
      fontWeight: 'bold' as const,
      color: 'white',
    },

    // Empty States
    emptyState: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      paddingHorizontal: 32,
    },
    emptyStateIcon: {
      fontSize: 64,
      marginBottom: 16,
      textAlign: 'center' as const,
    },
    emptyTitle: {
      fontSize: 24,
      fontWeight: 'bold' as const,
      color: colors.textColor,
      textAlign: 'center' as const,
      marginBottom: 8,
    },
    emptyText: {
      fontSize: 16,
      color: colors.textSecondary,
      textAlign: 'center' as const,
      lineHeight: 24,
      marginBottom: 24,
    },
    createGuildButton: {
      paddingVertical: 16,
      paddingHorizontal: 32,
      borderRadius: 16,
    } as const,
    createGuildButtonText: {
      fontSize: 18,
      fontWeight: 'bold' as const,
      color: 'white',
      textAlign: 'center' as const,
    },
    emptyChores: {
      borderRadius: 12,
      padding: 20,
      marginHorizontal: 4,
      alignItems: 'center' as const,
    },
    emptyChoresText: {
      fontSize: 16,
      color: colors.textSecondary,
      textAlign: 'center' as const,
    },
    loadingContainer: {
      borderRadius: 12,
      padding: 20,
      marginHorizontal: 4,
      alignItems: 'center' as const,
      marginBottom: 24,
    },
    loadingText: {
      fontSize: 16,
      color: colors.textSecondary,
    },

    // Weekly Chores Styles
    weekDaysContainer: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      marginTop: 8,
      paddingHorizontal: 4,
    },
    weekDay: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.textSecondary + '20',
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    currentWeekDay: {
      backgroundColor: colors.successColor,
    } as const,
    weekDayText: {
      fontSize: 12,
      fontWeight: '500' as const,
      color: colors.textSecondary,
    },
    currentWeekDayText: {
      color: 'white',
    } as const,

    // Dynamic color references for components
    primaryColor: colors.primaryColor,
    successColor: colors.successColor,
    questBlueColor: colors.questBlueColor,
  };
};

