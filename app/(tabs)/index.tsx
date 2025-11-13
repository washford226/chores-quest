import { useAchievementNotifications } from '@/components/achievements/AchievementNotificationProvider';
import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { getThemeById } from '@/constants/Themes';
import { useAvatarUnlock } from '@/contexts/AvatarUnlockContext';
import { useLevelRewardNotification } from '@/contexts/LevelRewardNotificationContext';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useThemeUnlock } from '@/contexts/ThemeUnlockContext';
import { useXPBanner } from '@/contexts/XPBannerContext';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCompleteChore, useCurrentWeekAllChoreInstances, useHouseholdRewards, useMyChoreInstances } from '../../lib/queries';
import { calculateXPProgress, useAuthStore, useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function TodaysChoresScreen() {
  const { userId, isAuthenticated } = useAuthStore();
  const { activeProfile, currentHouseholdId } = useUserStore();
  const { showLevelRewards } = useLevelRewardNotification();
  const { showAvatarUnlock } = useAvatarUnlock();
  const { showThemeUnlock } = useThemeUnlock();
  const { showUnlocks: showAchievementUnlocks } = useAchievementNotifications();
  const { showXPBanner } = useXPBanner();
  const [completedChores, setCompletedChores] = useState<Set<string>>(new Set());
  const [animatedValue] = useState(new Animated.Value(1));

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
  const { data: rewards = [] } = useHouseholdRewards(currentHouseholdId);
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

  // Process chore instances into categories
  const processedChores = React.useMemo(() => {
    if (!myChoreInstances) return { personal: [], group: [], weekly: [] };

    // Get today's date in YYYY-MM-DD format to avoid timezone issues
    const today = new Date();
    const todayString = today.getFullYear() + '-' + 
      String(today.getMonth() + 1).padStart(2, '0') + '-' + 
      String(today.getDate()).padStart(2, '0');
    
    const personal: any[] = [];
    const group: any[] = [];
    const weekly: any[] = [];

    // Process personal chores from myChoreInstances
    myChoreInstances.forEach((instance: any) => {
      // Parse the due date and get YYYY-MM-DD format for comparison
      const dueDate = new Date(instance.due_date);
      const instanceDateString = dueDate.getFullYear() + '-' + 
        String(dueDate.getMonth() + 1).padStart(2, '0') + '-' + 
        String(dueDate.getDate()).padStart(2, '0');
      
      // Determine the actual chore type from the chores table
      const choreType = instance.chores?.chore_type || 'daily';
      const assignmentStrategy = instance.chores?.assignment_strategy || 'single';
      
      const chore = {
        id: instance.id,
        name: instance.chores?.title || 'Untitled Chore',
        description: instance.chores?.description || '',
        points: instance.chores?.point_value || 0,
        difficulty: instance.chores?.difficulty || 1,
        completed: instance.status === 'completed',
        due_date: instance.due_date,
        type: choreType === 'weekly' ? 'weekly' : (assignmentStrategy === 'group' ? 'group' : 'personal'),
        chore_id: instance.chore_id,
        household_id: instance.household_id,
        assigned_to: instance.assigned_to,
        status: instance.status,
        completed_by: instance.completed_by,
        week_identifier: instance.week_identifier,
        generation_batch_id: instance.generation_batch_id,
        assignment_group: instance.assignment_group,
      };

      // Categorize based on due date and type
      if (choreType !== 'weekly') {
        // For non-weekly chores, include only today's chores
        const isToday = instanceDateString === todayString;
        
        if (isToday) {
          if (assignmentStrategy === 'group') {
            group.push({
              ...chore,
              assigned_to: ['You'], // Simplified for now
              completed_by: chore.completed ? ['You'] : [],
              my_part_completed: chore.completed,
            });
          } else {
            personal.push(chore);
          }
        }
      }
    });

    // Add weekly chores from allWeekChoreInstances
    if (allWeekChoreInstances && activeProfile?.id) {
      allWeekChoreInstances.forEach((instance: any) => {
        if (instance.chores?.chore_type === 'weekly' && instance.assigned_to === activeProfile.id) {
          const chore = {
            id: instance.id,
            name: instance.chores?.title || 'Untitled Chore',
            description: instance.chores?.description || '',
            points: instance.chores?.point_value || 0,
            difficulty: instance.chores?.difficulty || 1,
            completed: instance.status === 'completed',
            due_date: instance.due_date,
            type: 'weekly',
            chore_id: instance.chore_id,
            household_id: instance.household_id,
            assigned_to: instance.assigned_to,
            status: instance.status,
            completed_by: instance.completed_by,
            week_identifier: instance.week_identifier,
            generation_batch_id: instance.generation_batch_id,
            assignment_group: instance.assignment_group,
          };

          weekly.push(chore);
        }
      });
    }

    return { personal, group, weekly };
  }, [myChoreInstances, allWeekChoreInstances, activeProfile?.id]);

  // Utility function to render difficulty stars
  const renderDifficultyStars = (difficulty: number) => {
    const starCount = Math.min(Math.max(difficulty, 1), 5);
    return '⭐'.repeat(starCount);
  };

  // Get stats for progress display
  const allChores = [...processedChores.personal, ...processedChores.group, ...processedChores.weekly];
  const todaysChores = [...processedChores.personal, ...processedChores.group];
  const myPersonalChores = processedChores.personal.filter((chore: any) => !chore.completed && !completedChores.has(chore.id));
  const myGroupChores = processedChores.group.filter((chore: any) => !chore.my_part_completed && !completedChores.has(chore.id));
  const myWeeklyChores = processedChores.weekly.filter((chore: any) => !chore.completed && !completedChores.has(chore.id));
  
  const completedTodayChores = [
    ...todaysChores.filter((chore: any) => 
      chore.completed || 
      (chore.type === 'group' && chore.my_part_completed) ||
      completedChores.has(chore.id)
    ),
    ...processedChores.weekly.filter((chore: any) => 
      chore.completed || completedChores.has(chore.id)
    )
  ];
  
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

    console.log('🎯 Starting real chore completion for:', instanceId);
    console.log('🎯 Chore data received:', choreData);

    // IMMEDIATE UI FEEDBACK - Add to completed set right away
    setCompletedChores(prev => new Set([...prev, instanceId]));

    // Calculate old level before completion
    const oldXP = activeProfile?.total_xp || 0;
    const oldLevel = calculateXPProgress(oldXP).level;

    // OPTIMISTIC UI - Show XP animation immediately (all quests give 10 XP)
    const xpGained = 10;
    const newXP = oldXP + xpGained;
    const newLevel = calculateXPProgress(newXP).level;
    const leveledUp = newLevel > oldLevel;
    const choreName = choreData?.name || choreData?.title || 'Completed Chore';

    console.log(`📊 OPTIMISTIC XP: ${oldXP} → ${newXP} (gained ${xpGained}) | Level: ${oldLevel} → ${newLevel}`);
    console.log('🎬 Setting up IMMEDIATE completion animation for:', choreName);

    // Show XP banner IMMEDIATELY
    showXPBanner({
      amount: xpGained,
      oldXP,
      newXP,
      questName: choreName,
      oldLevel,
      newLevel,
      leveledUp
    });

    console.log('� Playing completion animation and showing notification...');

    console.log('🎭 Showing XP banner...');

    completeChoreInstance.mutate(
      { instanceId },
      {
        onSuccess: (data) => {
          console.log('🎉 Chore completion successful:', data);
          const actualXpGained = data.points_awarded;
          
          // Verify our optimistic XP was correct (all quests should give 10 XP)
          console.log(`✅ Confirmed XP gain: ${actualXpGained} (optimistic was correct: ${actualXpGained === xpGained})`);

          // DEFER HEAVY OPERATIONS - Handle these after user sees immediate feedback
          setTimeout(() => {
            // Handle level rewards
            if (data.level_rewards && data.level_rewards.length > 0) {
              console.log(`🎁 Showing level rewards notification for level ${newLevel}`);
              showLevelRewards(newLevel, data.level_rewards);
              
              // Process avatar and theme unlocks
              const avatarRewards = data.level_rewards.filter((reward: any) => reward.reward_type === 'avatar');
              const themeRewards = data.level_rewards.filter((reward: any) => reward.reward_type === 'theme');
              
              // Show avatar unlocks with delay
              if (avatarRewards.length > 0) {
                setTimeout(() => {
                  avatarRewards.forEach((reward: any) => {
                    showAvatarUnlock({
                      id: reward.id,
                      name: reward.name,
                      description: reward.description || 'New avatar unlocked!',
                      rarity: reward.rarity,
                      unlockedAt: new Date().toISOString(),
                      iconKey: reward.reward_id,
                    });
                  });
                }, 1500); // Reduced from 2000
              }
              
              // Show theme unlocks with delay
              if (themeRewards.length > 0) {
                setTimeout(() => {
                  themeRewards.forEach((reward: any) => {
                    const themeData = getThemeById(reward.id);
                    showThemeUnlock({
                      id: reward.id,
                      name: reward.name,
                      description: reward.description || 'New theme unlocked!',
                      rarity: reward.rarity,
                      unlockedAt: new Date().toISOString(),
                      primaryColor: themeData?.colors.primary || '#4CAF50',
                      secondaryColor: themeData?.colors.secondary || '#66BB6A',
                      accentColor: themeData?.colors.accent || '#81C784',
                      previewColors: [
                        themeData?.colors.primary || '#4CAF50', 
                        themeData?.colors.secondary || '#66BB6A', 
                        themeData?.colors.accent || '#81C784', 
                        themeData?.colors.success || '#A5D6A7'
                      ],
                      backgroundImage: themeData?.backgroundImage
                    });
                  });
                }, 3000); // Reduced from 4000
              }
            }

            // Handle achievement unlocks
            if (data.achievements_unlocked && data.achievements_unlocked.length > 0) {
              console.log('🏆 Achievements unlocked:', data.achievements_unlocked);
              setTimeout(() => {
                showAchievementUnlocks(data.achievements_unlocked);
              }, 500); // Reduced from 1000
            } else {
              console.log('📝 No new achievements unlocked this time');
            }

            // Process available rewards asynchronously
            const affordableRewards = rewards.filter(reward => {
              if (reward.reward_type === 'points') {
                return newXP >= (reward.points_required || 0);
              }
              return false;
            });

          }, 0); // Execute on next tick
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

  // TEST FUNCTION - Simulate quest completion for testing animations
  const handleTestCompletion = () => {
    const oldXP = activeProfile?.total_xp || 0;
    const oldLevel = calculateXPProgress(oldXP).level;
    
    // Simulate different completion scenarios with varying rewards
    const testScenarios = [
      { xp: 25, name: "Daily Room Cleaning 🧹", emoji: "🏠" },
      { xp: 50, name: "Kitchen Deep Clean 🍽️", emoji: "✨" },
      { xp: 100, name: "Weekly Laundry Marathon 👕", emoji: "🧺" },
      { xp: 200, name: "Mega House Organization 📦", emoji: "🏆" },
      { xp: 300, name: "Epic Garage Cleanup 🚗", emoji: "💪" },
      { xp: 15, name: "Quick Dish Duty 🍴", emoji: "⚡" },
      { xp: 75, name: "Bathroom Deep Scrub 🚿", emoji: "🧼" },
    ];
    
    const randomScenario = testScenarios[Math.floor(Math.random() * testScenarios.length)];
    const xpGained = randomScenario.xp;
    const newXP = oldXP + xpGained;
    const newLevel = calculateXPProgress(newXP).level;
    const leveledUp = newLevel > oldLevel;

    // Filter rewards that the user can now afford
    const affordableRewards = rewards.filter(reward => {
      if (reward.reward_type === 'points') {
        return newXP >= (reward.points_required || 0);
      }
      return false;
    });

    // Add some mock rewards if none exist for testing
    let testRewards = affordableRewards;
    if (testRewards.length === 0) {
      testRewards = [
        { 
          id: 'test1', 
          title: 'Extra Screen Time', 
          reward_category: 'activity' as const, 
          points_required: newXP - 50,
          household_id: currentHouseholdId || '',
          reward_type: 'points' as const,
          target_scope: 'individual' as const,
          active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          custom_icon: '📺',
          description: 'Test reward for animation',
          cooldown_days: 0,
          created_by: activeProfile?.id || ''
        },
        { 
          id: 'test2', 
          title: 'Choose Dinner', 
          reward_category: 'privilege' as const, 
          points_required: newXP - 25,
          household_id: currentHouseholdId || '',
          reward_type: 'points' as const,
          target_scope: 'individual' as const,
          active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          custom_icon: '🍽️',
          description: 'Test reward for animation',
          cooldown_days: 0,
          created_by: activeProfile?.id || ''
        },
        { 
          id: 'test3', 
          title: 'Stay Up Late', 
          reward_category: 'privilege' as const, 
          points_required: newXP - 10,
          household_id: currentHouseholdId || '',
          reward_type: 'points' as const,
          target_scope: 'individual' as const,
          active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          custom_icon: '🌙',
          description: 'Test reward for animation',
          cooldown_days: 0,
          created_by: activeProfile?.id || ''
        },
      ].filter(reward => reward.points_required <= newXP);
    }

    console.log(`🧪 Testing completion: ${randomScenario.name} (+${xpGained} XP)`);
    console.log(`📊 XP: ${oldXP} → ${newXP} ${leveledUp ? `🎉 LEVEL UP! ${oldLevel} → ${newLevel}` : ''}`);

    // Show XP banner for test
    showXPBanner({
      amount: xpGained,
      oldXP,
      newXP,
      questName: randomScenario.name,
      oldLevel,
      newLevel,
      leveledUp
    });

    console.log('🎬 Showing XP banner for test completion...');
  };

  // TEST FUNCTION - Test Achievement Unlock Animation
  const handleTestAchievement = () => {
    const testAchievements = [
      {
        achievement: {
          id: 'first-quest',
          title: 'First Quest Complete',
          description: 'Complete your very first quest',
          category: 'first_steps' as const,
          type: 'milestone' as const,
          trigger: 'chore_complete' as const,
          icon: '🌟',
          color: '#FFD700',
          rarity: 'common' as const,
          requirements: {
            chores_completed: 1
          },
          points: 50,
          hidden: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        user_achievement: {
          id: 'ua-1',
          user_id: activeProfile?.id || 'test-user',
          achievement_id: 'first-quest',
          unlocked_at: new Date().toISOString(),
          notified: false,
          featured: false
        },
        progress: {
          id: 'progress-1',
          user_id: activeProfile?.id || 'test-user',
          achievement_id: 'first-quest',
          current_progress: 1,
          target_progress: 1,
          completed: true,
          last_updated: new Date().toISOString()
        },
        is_new: true
      },
      {
        achievement: {
          id: 'early-bird',
          title: 'Early Bird',
          description: 'Complete a quest before 8 AM',
          category: 'special' as const,
          type: 'special' as const,
          trigger: 'chore_complete' as const,
          icon: '🐦',
          color: '#87CEEB',
          rarity: 'rare' as const,
          requirements: {
            chores_completed: 1
          },
          points: 25,
          hidden: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        user_achievement: {
          id: 'ua-2',
          user_id: activeProfile?.id || 'test-user',
          achievement_id: 'early-bird',
          unlocked_at: new Date().toISOString(),
          notified: false,
          featured: false
        },
        progress: {
          id: 'progress-2',
          user_id: activeProfile?.id || 'test-user',
          achievement_id: 'early-bird',
          current_progress: 1,
          target_progress: 1,
          completed: true,
          last_updated: new Date().toISOString()
        },
        is_new: true
      }
    ];

    console.log('🏆 Testing achievement unlock animation');
    showAchievementUnlocks(testAchievements);
  };

  // TEST FUNCTION - Test Avatar Unlock Animation
  const handleTestAvatar = () => {
    const testAvatars = [
      {
        id: 'test-avatar-1',
        name: 'Warrior Champion',
        description: 'A brave warrior ready for any quest!',
        rarity: 'epic' as const,
        unlockedAt: new Date().toISOString(),
        iconKey: 'warrior',
      },
      {
        id: 'test-avatar-2',
        name: 'Mystical Mage',
        description: 'Master of arcane arts and magical quests.',
        rarity: 'rare' as const,
        unlockedAt: new Date().toISOString(),
        iconKey: 'mage',
      },
      {
        id: 'test-avatar-3',
        name: 'Swift Archer',
        description: 'Precise and agile, perfect for stealth missions.',
        rarity: 'common' as const,
        unlockedAt: new Date().toISOString(),
        iconKey: 'archer',
      },
      {
        id: 'test-avatar-4',
        name: 'Shadow Rogue',
        description: 'A legendary figure who moves in shadows.',
        rarity: 'legendary' as const,
        unlockedAt: new Date().toISOString(),
        iconKey: 'rogue',
      }
    ];

    const randomAvatar = testAvatars[Math.floor(Math.random() * testAvatars.length)];
    console.log(`🎭 Testing avatar unlock: ${randomAvatar.name} (${randomAvatar.rarity})`);
    showAvatarUnlock(randomAvatar);
  };

  // TEST FUNCTION - Test Theme Unlock Animation
  const handleTestTheme = () => {
    const testThemes = [
      {
        id: 'test-theme-1',
        name: 'Ocean',
        description: 'Dive into the calming depths of the sea',
        rarity: 'rare' as const,
        unlockedAt: new Date().toISOString(),
        primaryColor: '#1E40AF',
        secondaryColor: '#3B82F6',
        accentColor: '#60A5FA',
        previewColors: ['#1E40AF', '#3B82F6', '#60A5FA', '#93C5FD'],
        backgroundImage: require('@/assets/images/themes/backgrounds/Ocean.jpg')
      },
      {
        id: 'test-theme-2',
        name: 'Dungeon',
        description: 'Dark and mysterious underground chambers',
        rarity: 'epic' as const,
        unlockedAt: new Date().toISOString(),
        primaryColor: '#4B5563',
        secondaryColor: '#6B7280',
        accentColor: '#9CA3AF',
        previewColors: ['#4B5563', '#6B7280', '#9CA3AF', '#D1D5DB'],
        backgroundImage: require('@/assets/images/themes/backgrounds/Dungeon.jpg')
      },
      {
        id: 'test-theme-3',
        name: 'Purple Forest',
        description: 'Mystical woodland with magical purple hues',
        rarity: 'legendary' as const,
        unlockedAt: new Date().toISOString(),
        primaryColor: '#7C3AED',
        secondaryColor: '#8B5CF6',
        accentColor: '#A78BFA',
        previewColors: ['#7C3AED', '#8B5CF6', '#A78BFA', '#C4B5FD'],
        backgroundImage: require('@/assets/images/themes/backgrounds/Purple_Forest.jpg')
      },
      {
        id: 'test-theme-4',
        name: 'Forest',
        description: 'Lush green woodland adventure',
        rarity: 'common' as const,
        unlockedAt: new Date().toISOString(),
        primaryColor: '#16A34A',
        secondaryColor: '#22C55E',
        accentColor: '#4ADE80',
        previewColors: ['#16A34A', '#22C55E', '#4ADE80', '#86EFAC'],
        backgroundImage: require('@/assets/images/themes/backgrounds/Forest.jpg')
      },
      {
        id: 'test-theme-5',
        name: 'Village',
        description: 'Cozy medieval village life',
        rarity: 'rare' as const,
        unlockedAt: new Date().toISOString(),
        primaryColor: '#D97706',
        secondaryColor: '#F59E0B',
        accentColor: '#FBBF24',
        previewColors: ['#D97706', '#F59E0B', '#FBBF24', '#FDE68A'],
        backgroundImage: require('@/assets/images/themes/backgrounds/Village.jpg')
      }
    ];

    const randomTheme = testThemes[Math.floor(Math.random() * testThemes.length)];
    console.log(`🎨 Testing theme unlock: ${randomTheme.name} (${randomTheme.rarity})`);
    showThemeUnlock(randomTheme);
  };

  // TEST FUNCTION - Test All Animations in Sequence
  const handleTestAllAnimations = () => {
    console.log('🎬 Testing all animations in sequence');
    
    // Start with quest completion
    handleTestCompletion();
    
    // Achievement after 2 seconds
    setTimeout(() => {
      handleTestAchievement();
    }, 2000);
    
    // Avatar after 6 seconds (giving achievement time to be seen)
    setTimeout(() => {
      handleTestAvatar();
    }, 6000);
    
    // Theme after 10 seconds
    setTimeout(() => {
      handleTestTheme();
    }, 10000);
  };

  // TEST FUNCTION - Add 500 XP for fast level testing
  const handleAdd10XP = async () => {
    if (!activeProfile?.id || !currentHouseholdId) return;
    
    console.log('🔥 Adding 500 XP for fast level testing...');
    
    const oldXP = activeProfile.total_xp || 0;
    const oldLevel = calculateXPProgress(oldXP).level;
    const newXP = oldXP + 500;
    const newLevel = calculateXPProgress(newXP).level;
    const leveledUp = newLevel > oldLevel;
    
    console.log(`📊 Manual XP: ${oldXP} → ${newXP} | Level: ${oldLevel} → ${newLevel}${leveledUp ? ' 🎉 LEVEL UP!' : ''}`);

    try {
      // Update XP in database
      const { data, error } = await supabase
        .from('profiles')
        .update({ total_xp: newXP })
        .eq('id', activeProfile.id)
        .select()
        .single();

      if (error) throw error;

      console.log('✅ XP updated in database successfully');
      
      // Update the user store to reflect the new XP immediately
      const { setActiveProfile } = useUserStore.getState();
      setActiveProfile({ 
        ...activeProfile, 
        total_xp: newXP 
      });

      // Check for milestone rewards if leveled up (new random system)
      if (leveledUp) {
        console.log('🎁 Checking for milestone rewards...');
        
        // Check each level between oldLevel and newLevel for milestones
        for (let level = oldLevel + 1; level <= newLevel; level++) {
          // Check if this level is a milestone (every 5 levels)
          if (level > 0 && level % 5 === 0) {
            console.log(`🎯 Reached milestone level: ${level}`);
            
            // Get user's existing unlocks to avoid duplicates
            const { data: existingUnlocks } = await supabase
              .from('user_reward_unlocks')
              .select('reward_pool_id')
              .eq('profile_id', activeProfile.id);
            
            const existingRewardIds = existingUnlocks?.map(unlock => unlock.reward_pool_id) || [];
            
            try {
              // Query all available rewards from the pool, excluding already unlocked
              let query = supabase
                .from('reward_pool')
                .select('*')
                .eq('is_active', true);
              
              // Only add exclusion filter if user has existing unlocks
              if (existingRewardIds.length > 0) {
                query = query.not('id', 'in', `(${existingRewardIds.join(',')})`);
              }
              
              const { data: availableRewards, error: rewardsError } = await query;
              
              if (rewardsError) {
                console.error(`❌ Error fetching available rewards for milestone ${level}:`, rewardsError);
                continue;
              }
              
              const eligibleRewards = availableRewards || [];
              
              if (eligibleRewards.length > 0) {
                // Select a random reward from available pool
                const randomReward = eligibleRewards[Math.floor(Math.random() * eligibleRewards.length)];
                
                console.log(`🎁 Selected random reward for level ${level}:`, randomReward);
                
                // Unlock the reward in database
                const { error: unlockError } = await supabase
                  .from('user_reward_unlocks')
                  .insert({
                    profile_id: activeProfile.id,
                    reward_pool_id: randomReward.id,
                    unlocked_at_level: level
                  });
                
                if (unlockError) {
                  console.error('❌ Failed to unlock reward in database:', unlockError);
                  continue;
                }
                
                console.log('✅ Reward unlocked in database:', randomReward.id);
                
                // Add to existing rewards to avoid duplicates in same session
                existingRewardIds.push(randomReward.id);
                
                // Show unlock animation based on reward type
                setTimeout(() => {
                  if (randomReward.reward_type === 'avatar') {
                    showAvatarUnlock({
                      id: randomReward.reward_id,
                      name: randomReward.name,
                      description: randomReward.description || `Unlocked at level ${level}!`,
                      rarity: randomReward.rarity,
                      unlockedAt: new Date().toISOString(),
                      iconKey: randomReward.reward_id,
                    });
                  } else if (randomReward.reward_type === 'theme') {
                    // Get the actual theme data for proper colors
                    const themeData = getThemeById(randomReward.reward_id);
                    
                    showThemeUnlock({
                      id: randomReward.reward_id,
                      name: randomReward.name,
                      description: randomReward.description || `Unlocked at level ${level}!`,
                      rarity: randomReward.rarity,
                      unlockedAt: new Date().toISOString(),
                      primaryColor: themeData?.colors.primary || '#4CAF50',
                      secondaryColor: themeData?.colors.secondary || '#66BB6A',
                      accentColor: themeData?.colors.accent || '#81C784',
                      previewColors: [
                        themeData?.colors.primary || '#4CAF50', 
                        themeData?.colors.secondary || '#66BB6A', 
                        themeData?.colors.accent || '#81C784', 
                        themeData?.colors.success || '#A5D6A7'
                      ],
                      backgroundImage: themeData?.backgroundImage
                    });
                  }
                }, 2000 + ((level - oldLevel - 1) * 3000)); // Stagger animations for multiple milestones
              } else {
                console.log(`📦 No available rewards remaining for milestone level ${level} (all unlocked!)`);
              }
            } catch (rewardError) {
              console.error(`❌ Failed to process reward for milestone level ${level}:`, rewardError);
            }
          }
        }
      } // End if leveledUp

      console.log('✅ Manual XP addition with new random reward system successful');
    } catch (error) {
      console.error('❌ Failed to add XP:', error);
    }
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
                <ThemedText style={styles.headerSubtext}>Ready for today&apos;s epic quests?</ThemedText>
              </View>
            </ThemedView>
          </Animated.View>

          {/* TEST BUTTONS SECTION - Remove in production */}
          <ThemedView style={styles.testButtonContainer}>
            <ThemedText style={styles.testSectionTitle}>
              🧪 Animation Test Suite
            </ThemedText>
            
            {/* Individual Test Buttons */}
            <View style={styles.testButtonRow}>
              <TouchableOpacity 
                style={[styles.testButtonSmall, { backgroundColor: warningColor }]}
                onPress={handleTestCompletion}
              >
                <ThemedText style={styles.testButtonSmallText}>
                  🏆 Quest
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.testButtonSmall, { backgroundColor: successColor }]}
                onPress={handleTestAchievement}
              >
                <ThemedText style={styles.testButtonSmallText}>
                  🌟 Achievement
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.testButtonSmall, { backgroundColor: infoColor }]}
                onPress={handleTestAvatar}
              >
                <ThemedText style={styles.testButtonSmallText}>
                  🎭 Avatar
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.testButtonSmall, { backgroundColor: primaryColor }]}
                onPress={handleTestTheme}
              >
                <ThemedText style={styles.testButtonSmallText}>
                  🎨 Theme
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.testButtonSmall, { backgroundColor: '#FF9500' }]}
                onPress={handleAdd10XP}
              >
                <ThemedText style={styles.testButtonSmallText}>
                  � +500 XP
                </ThemedText>
              </TouchableOpacity>
            </View>

            {/* Test All Button */}
            <TouchableOpacity 
              style={[styles.testButton, { backgroundColor: errorColor }]}
              onPress={handleTestAllAnimations}
            >
              <ThemedText style={styles.testButtonText}>
                🎬 Test All Animations (Sequence)
              </ThemedText>
            </TouchableOpacity>
          </ThemedView>

          {/* Rest of the content... */}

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
                  <ThemedText style={styles.progressTitle}>Today&apos;s Progress</ThemedText>
                  <View style={styles.progressStats}>
                    <View style={styles.statItem}>
                      <ThemedText style={[styles.statNumber, { color: successColor }]}>
                        {completedTodayChores.length}/{todaysChores.length}
                      </ThemedText>
                      <ThemedText style={styles.statLabel}>Quests</ThemedText>
                    </View>
                    <View style={styles.statItem}>
                      <ThemedText style={[styles.statNumber, { color: warningColor }]}>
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
                      primaryColor={primaryColor}
                      successColor={successColor}
                      infoColor={infoColor}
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
                      successColor={successColor}
                      infoColor={infoColor}
                    />
                  ))}
                </View>
              )}

              {/* Weekly Chores Section */}
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>📅 Your Weekly Chores</ThemedText>
                <ThemedText style={styles.sectionSubtitle}>Complete anytime this week</ThemedText>
                {myWeeklyChores.length > 0 ? (
                  <>
                    {myWeeklyChores.map((chore: any) => (
                      chore.type === 'weekly-group' ? (
                        <GroupChoreCard 
                          key={chore.id} 
                          chore={chore} 
                          onComplete={handleCompleteChore}
                          renderDifficultyStars={renderDifficultyStars}
                          styles={styles}
                          completedChores={completedChores}
                          successColor={successColor}
                          infoColor={infoColor}
                        />
                      ) : (
                        <ChoreCard 
                          key={chore.id} 
                          chore={chore} 
                          onComplete={handleCompleteChore}
                          renderDifficultyStars={renderDifficultyStars}
                          styles={styles}
                          completedChores={completedChores}
                          primaryColor={primaryColor}
                          successColor={successColor}
                          infoColor={infoColor}
                        />
                      )
                    ))}
                  </>
                ) : (
                  <View style={styles.emptyState}>
                    <ThemedText style={styles.emptyText}>
                      No weekly chores assigned to you this week! 🎉
                    </ThemedText>
                  </View>
                )}
              </View>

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
                      <View style={[styles.completedPoints, { backgroundColor: warningColor }]}>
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
const ChoreCard = ({ chore, onComplete, renderDifficultyStars, styles, completedChores, primaryColor, successColor, infoColor }: any) => {
  const isCompleted = chore.completed || completedChores.has(chore.id);
  const [isProcessing, setIsProcessing] = React.useState(false);
  
  const handleComplete = () => {
    setIsProcessing(true);
    onComplete(chore.id, chore);
    // Reset processing state after a short delay
    setTimeout(() => setIsProcessing(false), 2000);
  };
  
  const getTypeLabel = (chore: any) => {
    if (chore.due_date === 'today') return 'Today';
    if (chore.due_date === 'this week') return 'This Week';
    // Format the actual due date nicely
    if (chore.due_date) {
      const dueDate = new Date(chore.due_date);
      const isToday = dueDate.toDateString() === new Date().toDateString();
      
      if (isToday) {
        return 'Today';
      } else {
        return dueDate.toLocaleDateString();
      }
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
            <ThemedText style={styles.choreStars}>{renderDifficultyStars(chore.difficulty)}</ThemedText>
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
          { backgroundColor: isCompleted ? successColor : primaryColor },
          isProcessing && { opacity: 0.7 }
        ]}
        onPress={handleComplete}
        disabled={isCompleted || isProcessing}
      >
        <ThemedText style={styles.completeButtonText}>
          {isProcessing ? '⏳ Completing...' : isCompleted ? '✅ Complete' : '⚔️ Complete Quest'}
        </ThemedText>
      </TouchableOpacity>
    </ThemedView>
  );
};

// Group Chore Card Component
const GroupChoreCard = ({ chore, onComplete, renderDifficultyStars, styles, completedChores, successColor, infoColor }: any) => {
  const isCompleted = chore.completed || chore.my_part_completed || completedChores.has(chore.id);
  const [isProcessing, setIsProcessing] = React.useState(false);
  
  const handleComplete = () => {
    setIsProcessing(true);
    onComplete(chore.id, chore);
    // Reset processing state after a short delay
    setTimeout(() => setIsProcessing(false), 2000);
  };
  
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
            <ThemedText style={styles.choreStars}>{renderDifficultyStars(chore.difficulty)}</ThemedText>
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
          { backgroundColor: isCompleted ? successColor : infoColor },
          isProcessing && { opacity: 0.7 }
        ]}
        onPress={handleComplete}
        disabled={isCompleted || isProcessing}
      >
        <ThemedText style={styles.completeButtonText}>
          {isProcessing ? '⏳ Completing...' : isCompleted ? '✅ Your Part Complete' : '🤝 Complete Your Part'}
        </ThemedText>
      </TouchableOpacity>
    </ThemedView>
  );
};

// Dynamic styles that use theme colors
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
      paddingHorizontal: 16,
    } as const,
    
    // Header Styles
    header: {
      paddingTop: 20,
      paddingBottom: 20,
    } as const,
    headerCard: {
      backgroundColor: colors.backgroundCard,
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

    // Test Button Styles (Remove in production)
    testButtonContainer: {
      paddingHorizontal: 4,
      paddingVertical: 10,
      marginBottom: 20,
    } as const,
    testSectionTitle: {
      fontSize: 16,
      fontWeight: 'bold' as const,
      color: colors.textColor,
      textAlign: 'center' as const,
      marginBottom: 12,
    } as const,
    testButtonRow: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      gap: 8,
      marginBottom: 12,
    } as const,
    testButtonSmall: {
      flex: 1,
      paddingVertical: 8,
      paddingHorizontal: 8,
      borderRadius: 16,
      alignItems: 'center' as const,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 2,
    } as const,
    testButtonSmallText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '600' as const,
      textAlign: 'center' as const,
    } as const,
    testButton: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 25,
      alignItems: 'center' as const,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    } as const,
    testButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600' as const,
    } as const,

    // Progress Card Styles
    progressCard: {
      backgroundColor: colors.backgroundCard,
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
      backgroundColor: colors.backgroundCard,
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
      color: colors.warningColor,
    },
    personalBadge: {
      backgroundColor: colors.infoColor + '20',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
    } as const,
    personalBadgeText: {
      fontSize: 10,
      color: colors.infoColor,
      fontWeight: '600' as const,
    },
    groupBadge: {
      backgroundColor: colors.primaryColor + '20',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
    } as const,
    groupBadgeText: {
      fontSize: 10,
      color: colors.primaryColor,
      fontWeight: '600' as const,
    },
    weeklyBadge: {
      backgroundColor: colors.warningColor + '20',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 2,
    } as const,
    weeklyBadgeText: {
      fontSize: 10,
      color: colors.warningColor,
      fontWeight: '600' as const,
    },
    choreRewards: {
      alignItems: 'flex-end' as const,
    },
    pointsReward: {
      backgroundColor: colors.warningColor,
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
      backgroundColor: colors.backgroundCard,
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
      backgroundColor: colors.primaryColor,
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
      backgroundColor: colors.backgroundCard,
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
      backgroundColor: colors.backgroundCard,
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

    // Modal Styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      padding: 20,
    },
    modalContent: {
      width: '100%',
      maxWidth: 400,
    } as const,
    modalCard: {
      borderRadius: 20,
      padding: 24,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
      elevation: 8,
    } as const,
    modalHeader: {
      alignItems: 'center' as const,
      marginBottom: 20,
    },
    modalIcon: {
      fontSize: 48,
      marginBottom: 12,
    },
    modalTitle: {
      fontSize: 24,
      fontWeight: 'bold' as const,
      color: colors.textColor,
      marginBottom: 4,
      textAlign: 'center' as const,
    },
    modalSubtitle: {
      fontSize: 16,
      color: colors.textSecondary,
      textAlign: 'center' as const,
    },
    xpSection: {
      alignItems: 'center' as const,
      marginBottom: 20,
    },
    xpBadge: {
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    } as const,
    xpText: {
      fontSize: 20,
      fontWeight: 'bold' as const,
      color: 'white',
    },
    levelUpSection: {
      padding: 16,
      borderRadius: 12,
      alignItems: 'center' as const,
      marginBottom: 20,
    } as const,
    levelUpIcon: {
      fontSize: 32,
      marginBottom: 8,
    },
    levelUpText: {
      fontSize: 18,
      fontWeight: 'bold' as const,
      color: colors.textColor,
      marginBottom: 4,
    },
    levelUpDetails: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    rewardsSection: {
      marginBottom: 20,
    } as const,
    rewardsTitle: {
      fontSize: 18,
      fontWeight: 'bold' as const,
      color: colors.textColor,
      marginBottom: 12,
      textAlign: 'center' as const,
    },
    rewardsList: {
      maxHeight: 120,
      marginBottom: 12,
    } as const,
    rewardItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      padding: 12,
      borderRadius: 8,
      marginBottom: 8,
    },
    rewardInfo: {
      flex: 1,
    } as const,
    rewardName: {
      fontSize: 14,
      fontWeight: '600' as const,
      color: colors.textColor,
      marginBottom: 2,
    },
    rewardDetails: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    rewardBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    } as const,
    rewardBadgeText: {
      fontSize: 10,
      fontWeight: 'bold' as const,
      color: 'white',
    },
    viewRewardsButton: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 12,
      alignItems: 'center' as const,
    } as const,
    viewRewardsButtonText: {
      fontSize: 14,
      fontWeight: 'bold' as const,
      color: 'white',
    },
    closeButton: {
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 12,
      alignItems: 'center' as const,
    } as const,
    closeButtonText: {
      fontSize: 16,
      fontWeight: 'bold' as const,
      color: 'white',
    },
  };
};

