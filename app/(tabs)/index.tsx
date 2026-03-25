import { PointsAnimation } from '@/components/PointsAnimation';
import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { getPrizeIcon, useAnimationOrchestrator } from '@/contexts/AnimationOrchestratorContext';
import { useThemeColor } from '@/contexts/ThemeContext';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCompleteChore, useCurrentWeekAllChoreInstances, useHouseholdPrizes, useMyChoreInstances } from '../../lib/queries';
import { useAuthStore, useUserStore } from '../../lib/store';

export default function TodaysChoresScreen() {
  const { userId, isAuthenticated } = useAuthStore();
  const { activeProfile, currentHouseholdId } = useUserStore();
  const { playAnimationSequence } = useAnimationOrchestrator();
  const [completedChores, setCompletedChores] = useState<Set<string>>(new Set());
  const [animatedValue] = useState(new Animated.Value(1));
  const [showPointsAnimation, setShowPointsAnimation] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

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
  const warningColor = useThemeColor('warning');
  const infoColor = useThemeColor('info');

  // Queries
  const { data: myChoreInstances = [], isLoading: choresLoading } = useMyChoreInstances(activeProfile?.id);
  const { data: allWeekChoreInstances = [] } = useCurrentWeekAllChoreInstances(currentHouseholdId);
  const { data: rewards = [] } = useHouseholdPrizes(currentHouseholdId);
  const completeChoreInstance = useCompleteChore();

  // Redirect to auth if not authenticated  
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/auth/index' as any);
    }
  }, [isAuthenticated]);

  // Create dynamic styles
  const styles = createStyles({
    primaryColor,
    backgroundColor,
    backgroundCard,
    textColor,
    textSecondary,
    textMuted,
    borderColor,
    successColor,
    errorColor,
    warningColor,
    infoColor,
  });

  // Get today's chores
  const todaysChores = myChoreInstances.filter(chore => {
    if (chore.completed) return false;
    
    const today = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const todayName = dayNames[today.getDay()] as keyof typeof chore.chore_template.frequency;
    
    return chore.chore_template.frequency[todayName];
  });

  // Get todays completed chores count for progress
  const todaysCompletedCount = allWeekChoreInstances.filter(chore => {
    if (!chore.completed) return false;
    
    const today = new Date();
    const choreDate = new Date(chore.scheduled_date);
    
    return choreDate.toDateString() === today.toDateString();
  }).length;

  // Get total daily chores for today across household
  const todaysTotalChores = allWeekChoreInstances.filter(chore => {
    const today = new Date();
    const choreDate = new Date(chore.scheduled_date);
    
    return choreDate.toDateString() === today.toDateString();
  }).length;

  // Handle chore completion with orchestrated animations
  const handleCompleteChore = (instanceId: string, choreName: string, xpReward: number) => {
    // OPTIMISTIC UPDATE - immediately mark as completed in UI
    setCompletedChores(prev => new Set([...prev, instanceId]));

    // Set up basic animation data
    let animationData: any = {
      xpGained: xpReward,
      prizeData: [],
      achievements: []
    };

    // Points animation
    setPointsEarned(xpReward);
    setShowPointsAnimation(true);

    // Complete the chore
    completeChoreInstance.mutate(
      { instanceId },
      {
        onSuccess: (data) => {
          console.log('Chore completion response:', data);
          
          // Get user's current stats for level calculations
          const currentXP = activeProfile?.total_xp || 0;
          const actualXpGained = data.points_awarded || xpReward;
          const newXP = currentXP + actualXpGained;
          animationData.xpGained = actualXpGained;

          // Prepare prize data for banners
          const prizeData: any[] = [];
          if (rewards && rewards.length > 0) {
            for (const reward of rewards) {
              if (reward.prize_type !== 'points') continue;
              
              const currentProgress = newXP;
              const pointsRequired = reward.points_required || 0;
              const progressPercentage = Math.min(100, (currentProgress / pointsRequired) * 100);
              const isUnlocked = currentProgress >= pointsRequired;
              
              // Calculate old progress to see if there's meaningful change
              const oldProgress = currentXP; 
            
              // Only show prize banner if there's meaningful progress or it's newly unlocked
              const oldPercentage = reward.points_required 
                ? Math.min(100, (oldProgress / reward.points_required) * 100)
                : 0;
            
              if (progressPercentage > oldPercentage || isUnlocked) {
                prizeData.push({
                  prizeTitle: reward.title,
                  prizeDescription: reward.description,
                  prizeCategory: reward.prize_category,
                  prizeIcon: getPrizeIcon(reward.prize_category),
                  questName: choreName,
                  pointsEarned: actualXpGained,
                  totalPoints: currentProgress,
                  pointsRequired: reward.points_required || 0,
                  progressPercentage,
                  isUnlocked,
                  targetScope: reward.target_scope,
                });
              }
            }
            animationData.prizeData = prizeData;

            // Prepare achievement data
            if (data.achievements_unlocked && data.achievements_unlocked.length > 0) {
              animationData.achievements = data.achievements_unlocked;
            }

            // Play the orchestrated animation sequence
            console.log('🎬 Playing orchestrated animation sequence');
            playAnimationSequence(animationData);
          }
        },
        onError: (error: any) => {
          console.error('Error completing chore:', error);
          
          // REVERT OPTIMISTIC UPDATE on error
          setCompletedChores(prev => {
            const newSet = new Set(prev);
            newSet.delete(instanceId);
            return newSet;
          });
          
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
                style={styles.createGuildButton}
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
    const currentDayIndex = (today.getDay() + 6) % 7; // Convert Sunday=0 to Monday=0

    return (
      <ThemedBackground overlay={true} overlayOpacity={0.1}>
        <SafeAreaView style={styles.container}>
          {/* Points Animation */}
          <PointsAnimation
            visible={showPointsAnimation}
            points={pointsEarned}
            onComplete={() => setShowPointsAnimation(false)}
            style={{
              top: '50%',
              left: '50%',
              marginLeft: -75,
              marginTop: -40,
            }}
          />
          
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
                  <ThemedText style={styles.headerSubtext}>Ready for today&apos;s epic quests?</ThemedText>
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
                    <ThemedText style={styles.progressTitle}>Guild Progress</ThemedText>
                    <ThemedText style={styles.progressSubtitle}>Today&apos;s Quest Completion</ThemedText>
                  </View>
                  
                  <View style={styles.progressContainer}>
                    <View style={styles.progressBarBackground}>
                      <View 
                        style={[
                          styles.progressBarFill, 
                          { 
                            width: `${todaysTotalChores > 0 ? (todaysCompletedCount / todaysTotalChores) * 100 : 0}%`,
                            backgroundColor: primaryColor 
                          }
                        ]} 
                      />
                    </View>
                    <ThemedText style={styles.progressText}>
                      {todaysCompletedCount} / {todaysTotalChores} quests completed
                    </ThemedText>
                  </View>
                </ThemedView>

                {/* Today's Chores */}
                <View style={styles.section}>
                  <ThemedText style={styles.sectionTitle}>Today&apos;s Quests ⚔️</ThemedText>
                  {todaysChores.length === 0 ? (
                    <ThemedView style={styles.emptyChoresCard}>
                      <ThemedText style={styles.emptyChoresIcon}>🎉</ThemedText>
                      <ThemedText style={styles.emptyChoresTitle}>All Done!</ThemedText>
                      <ThemedText style={styles.emptyChoresText}>
                        You've completed all your quests for today! Take a well-deserved break, champion!
                      </ThemedText>
                    </ThemedView>
                  ) : (
                    todaysChores.map((choreInstance) => {
                      const isCompleted = completedChores.has(choreInstance.id);
                      const choreTemplate = choreInstance.chore_template;

                      return (
                        <ThemedView 
                          key={choreInstance.id} 
                          style={[
                            styles.choreCard,
                            isCompleted && styles.choreCardCompleted
                          ]}
                        >
                          <View style={styles.choreHeader}>
                            <View style={styles.choreInfo}>
                              <ThemedText style={[
                                styles.choreTitle,
                                isCompleted && styles.choreCompletedText
                              ]}>
                                {choreTemplate.title}
                              </ThemedText>
                              {choreTemplate.description && (
                                <ThemedText style={[
                                  styles.choreDescription,
                                  isCompleted && styles.choreCompletedText
                                ]}>
                                  {choreTemplate.description}
                                </ThemedText>
                              )}
                            </View>
                            
                            {isCompleted ? (
                              <View style={[styles.completedBadge, { backgroundColor: successColor }]}>
                                <ThemedText style={styles.completedBadgeText}>✓ Done</ThemedText>
                              </View>
                            ) : (
                              <TouchableOpacity
                                style={[styles.completeButton, { backgroundColor: primaryColor }]}
                                onPress={() => handleCompleteChore(
                                  choreInstance.id, 
                                  choreTemplate.title, 
                                  choreTemplate.xp_reward
                                )}
                              >
                                <ThemedText style={styles.completeButtonText}>
                                  Complete (+{choreTemplate.xp_reward} XP)
                                </ThemedText>
                              </TouchableOpacity>
                            )}
                          </View>

                          {choreTemplate.estimated_duration && (
                            <View style={styles.choreFooter}>
                              <ThemedText style={styles.choreMeta}>
                                ⏱️ ~{choreTemplate.estimated_duration} min
                              </ThemedText>
                              <ThemedText style={[styles.choreXP, { color: primaryColor }]}>
                                ⭐ {choreTemplate.xp_reward} XP
                              </ThemedText>
                            </View>
                          )}
                        </ThemedView>
                      );
                    })
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </ThemedBackground>
    );
  }

  const createStyles = (colors: {
    primaryColor: string;
    backgroundColor: string;
    backgroundCard: string;
    textColor: string;
    textSecondary: string;
    textMuted: string;
    borderColor: string;
    successColor: string;
    errorColor: string;
    warningColor: string;
    infoColor: string;
  }) => {
    return {
      container: {
        flex: 1,
      } as const,
      scrollView: {
        flex: 1,
      } as const,
      header: {
        marginBottom: 20,
      } as const,
      headerCard: {
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 16,
        padding: 20,
      } as const,
      headerContent: {
        alignItems: 'center' as const,
      },
      dateHeader: {
        fontSize: 16,
        fontWeight: '600' as const,
        color: colors.textSecondary,
        marginBottom: 4,
      },
      greeting: {
        fontSize: 24,
        fontWeight: 'bold' as const,
        color: colors.textColor,
        marginBottom: 2,
      },
      playerName: {
        fontSize: 20,
        fontWeight: '700' as const,
        marginBottom: 4,
      },
      headerSubtext: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center' as const,
      },
      loadingContainer: {
        padding: 40,
        alignItems: 'center' as const,
      } as const,
      loadingText: {
        fontSize: 16,
        color: colors.textSecondary,
      },
      progressCard: {
        marginHorizontal: 16,
        marginBottom: 20,
        borderRadius: 16,
        padding: 20,
      } as const,
      progressHeader: {
        marginBottom: 16,
        alignItems: 'center' as const,
      },
      progressTitle: {
        fontSize: 18,
        fontWeight: 'bold' as const,
        color: colors.textColor,
        marginBottom: 4,
      },
      progressSubtitle: {
        fontSize: 14,
        color: colors.textSecondary,
      },
      progressContainer: {
        alignItems: 'center' as const,
      },
      progressBarBackground: {
        width: '100%',
        height: 12,
        backgroundColor: colors.borderColor,
        borderRadius: 6,
        marginBottom: 12,
      } as const,
      progressBarFill: {
        height: '100%',
        borderRadius: 6,
      } as const,
      progressText: {
        fontSize: 14,
        fontWeight: '500' as const,
        color: colors.textColor,
      },
      section: {
        marginBottom: 24,
      } as const,
      sectionTitle: {
        fontSize: 22,
        fontWeight: 'bold' as const,
        color: colors.textColor,
        marginHorizontal: 16,
        marginBottom: 16,
      },
      emptyChoresCard: {
        marginHorizontal: 16,
        borderRadius: 16,
        padding: 32,
        alignItems: 'center' as const,
      } as const,
      emptyChoresIcon: {
        fontSize: 48,
        marginBottom: 16,
      },
      emptyChoresTitle: {
        fontSize: 20,
        fontWeight: 'bold' as const,
        color: colors.textColor,
        marginBottom: 8,
        textAlign: 'center' as const,
      },
      emptyChoresText: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center' as const,
        lineHeight: 20,
      },
      choreCard: {
        marginHorizontal: 16,
        marginBottom: 12,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.borderColor,
      } as const,
      choreCardCompleted: {
        opacity: 0.7,
        borderColor: colors.successColor,
        backgroundColor: colors.backgroundCard,
      } as const,
      choreHeader: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'flex-start' as const,
        marginBottom: 8,
      },
      choreInfo: {
        flex: 1,
        marginRight: 12,
      } as const,
      choreTitle: {
        fontSize: 16,
        fontWeight: '600' as const,
        color: colors.textColor,
        marginBottom: 4,
      },
      choreDescription: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 20,
      },
      choreCompletedText: {
        textDecorationLine: 'line-through' as const,
        color: colors.textMuted,
      },
      completeButton: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
      } as const,
      completeButtonText: {
        color: 'white',
        fontSize: 12,
        fontWeight: '600' as const,
      },
      completedBadge: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
      } as const,
      completedBadgeText: {
        color: 'white',
        fontSize: 12,
        fontWeight: '600' as const,
      },
      choreFooter: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: colors.borderColor,
      },
      choreMeta: {
        fontSize: 12,
        color: colors.textMuted,
      },
      choreXP: {
        fontSize: 12,
        fontWeight: '600' as const,
      },
      emptyState: {
        flex: 1,
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
        padding: 32,
      } as const,
      emptyStateIcon: {
        fontSize: 64,
        marginBottom: 20,
      },
      emptyTitle: {
        fontSize: 24,
        fontWeight: 'bold' as const,
        color: colors.textColor,
        marginBottom: 12,
        textAlign: 'center' as const,
      },
      emptyText: {
        fontSize: 16,
        color: colors.textSecondary,
        textAlign: 'center' as const,
        lineHeight: 24,
        marginBottom: 24,
      },
      createGuildButton: {
        backgroundColor: colors.primaryColor,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 12,
      } as const,
      createGuildButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600' as const,
      },
    };
  };