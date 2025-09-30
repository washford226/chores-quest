import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useCreateChore, useCurrentWeekChoreInstances, useDeleteChore, useHouseholdChoreInstances, useHouseholdChores } from '../../lib/queries';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { generateCurrentWeekInstances, getNextMonday } from '../../lib/utils/choreUtils';

export default function GuildMasterScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const queryClient = useQueryClient();
  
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
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Enhanced form state
  const [newChoreName, setNewChoreName] = useState('');
  const [newChoreDesc, setNewChoreDesc] = useState('');
  const [choreWeight, setChoreWeight] = useState<number>(3); // Difficulty level: Easy(1), Medium(3), Hard(5)
  const [pointValue, setPointValue] = useState<number>(10); // Points rewarded
  const [choreType, setChoreType] = useState<'once' | 'daily' | 'weekly' | 'monthly'>('daily');
  
  // Daily settings
  const [dailyCustomDays, setDailyCustomDays] = useState<boolean>(false);
  const [dailyDays, setDailyDays] = useState<number[]>([0,1,2,3,4,5,6]); // Default all 7 days (Sun=0, Mon=1, ... Sat=6)
  
  // Weekly settings - now about frequency, not days
  const [weeklyFrequency, setWeeklyFrequency] = useState<'every' | 'every_other' | 'every_third' | 'custom'>('every');
  const [weeklyCustomWeeks, setWeeklyCustomWeeks] = useState<number[]>([1]); // Week 1 of month
  
  // Monthly settings
  const [monthlyTiming, setMonthlyTiming] = useState<'early' | 'mid' | 'late'>('early');
  const [monthlyDayType, setMonthlyDayType] = useState<'specific' | 'weekday'>('specific');
  const [monthlyDayValue, setMonthlyDayValue] = useState<number>(1); // Day number or weekday
  
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [assignmentType, setAssignmentType] = useState<'single' | 'multiple-all' | 'multiple-one' | 'auto-weight'>('auto-weight');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  // Day navigation for assignments
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedDateString, setSelectedDateString] = useState<string>(new Date().toISOString().split('T')[0]);

  // Queries for real data
  const { data: householdChores = [], isLoading: choresLoading } = useHouseholdChores(currentHouseholdId);
  const { data: dailyChoreInstances = [], isLoading: dailyInstancesLoading } = useHouseholdChoreInstances(currentHouseholdId, selectedDateString);
  
  // Get current week's Sunday date for weekly chores (they're typically due on Sunday)
  // Use the new week identifier approach to get weekly chores
  const { data: weeklyChoreInstances = [], isLoading: weeklyInstancesLoading } = useCurrentWeekChoreInstances(currentHouseholdId);
  
  // Debug weekly instances
  React.useEffect(() => {
    console.log('Weekly chore instances for current week:', weeklyChoreInstances);
  }, [weeklyChoreInstances]);
  
  const createChoreMutation = useCreateChore();
  const deleteChoreMutation = useDeleteChore();

  // Utility function to render difficulty stars
  const renderDifficultyStars = (weight: number | null | undefined) => {
    const starCount = weight ? Math.min(Math.max(weight, 1), 5) : 1; // Default to 1 star, max 5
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
        .from('chore_instances')
        .select('id')
        .eq('household_id', currentHouseholdId)
        .eq('status', 'completed')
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
              weight,
              point_value
            )
          `)
          .eq('assigned_to', profile.id)
          .eq('status', 'pending')
          .eq('household_id', currentHouseholdId);

        if (!error && activeChores) {
          const totalWorkload = activeChores.reduce((sum, instance) => {
            const choreWeight = (instance.chores as any)?.weight || 1;
            return sum + choreWeight;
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

  const handleCreateChore = async () => {
    if (!newChoreName.trim()) {
      Alert.alert('Error', 'Please enter a quest name');
      return;
    }

    if (!currentHouseholdId) {
      Alert.alert('Error', 'No household selected');
      return;
    }

    if (selectedMembers.length === 0) {
      Alert.alert('Error', 'Please select at least one member for this quest');
      return;
    }

    // For daily with custom days, check if any days are selected
    if (choreType === 'daily' && dailyCustomDays && dailyDays.length === 0) {
      Alert.alert('Error', 'Please select at least one day for daily quests');
      return;
    }

    try {
      // Get next Monday for scheduling
      const nextMonday = getNextMonday();
      
      // Create the quest template (no instances yet)
      createChoreMutation.mutate({
        household_id: currentHouseholdId,
        title: newChoreName.trim(),
        description: newChoreDesc.trim() || undefined,
        chore_type: choreType,
        // Daily settings
        daily_custom_days: choreType === 'daily' ? dailyCustomDays : undefined,
        daily_days: choreType === 'daily' ? (dailyCustomDays ? dailyDays : [0,1,2,3,4,5,6]) : undefined,
        // Weekly settings
        weekly_frequency: choreType === 'weekly' ? weeklyFrequency : undefined,
        weekly_custom_weeks: choreType === 'weekly' && weeklyFrequency === 'custom' ? weeklyCustomWeeks : undefined,
        // Monthly settings
        monthly_timing: choreType === 'monthly' ? monthlyTiming : undefined,
        monthly_day_type: choreType === 'monthly' ? monthlyDayType : undefined,
        monthly_day_value: choreType === 'monthly' ? monthlyDayValue : undefined,
        weight: choreWeight,
        point_value: pointValue,
        active: true,
        // Quest generation settings
        assignment_strategy: assignmentType === 'auto-weight' ? 'smart' : 
                           assignmentType === 'single' ? 'single' :
                           assignmentType === 'multiple-all' ? 'all' : 'group',
        next_generation_date: nextMonday.toISOString(),
      }, {
        onSuccess: async (newChore: any) => {
          // Handle smart assignment by randomly selecting from eligible members
          let actualAssignmentType = assignmentType;
          let actualSelectedMembers = selectedMembers;
          
          if (assignmentType === 'auto-weight') {
            // Smart assignment: randomly select from eligible members
            if (selectedMembers.length > 0) {
              const randomIndex = Math.floor(Math.random() * selectedMembers.length);
              const randomlySelectedMember = selectedMembers[randomIndex];
              
              console.log('Smart assignment - randomly selected member:', randomlySelectedMember, 'from eligible:', selectedMembers);
              actualAssignmentType = 'single';
              actualSelectedMembers = [randomlySelectedMember];
            } else {
              throw new Error('No eligible members selected for smart assignment');
            }
          }

          // Create quest instances for the current week immediately using tested utility
          const instances = generateCurrentWeekInstances(
            {
              id: newChore.id,
              household_id: newChore.household_id,
              chore_type: newChore.chore_type,
              daily_custom_days: newChore.daily_custom_days,
              daily_days: newChore.daily_days,
              weekly_frequency: newChore.weekly_frequency,
              title: newChore.title
            },
            actualAssignmentType,
            actualSelectedMembers
          );
          
          console.log('Generated instances for current week:', instances.length);
          console.log('Original assignment type:', assignmentType);
          console.log('Actual assignment type:', actualAssignmentType);
          console.log('Chore type:', newChore.chore_type);
          
          let currentWeekSuccess = true;
          if (instances.length > 0) {
            const { error } = await supabase
              .from('chore_instances')
              .insert(instances);
            
            if (error) {
              console.error('Error creating current week instances:', error);
              currentWeekSuccess = false;
            } else {
              console.log('Successfully inserted instances:', instances.length);
              
              // Invalidate all chore instance queries to refresh the UI
              queryClient.invalidateQueries({ queryKey: ['household-chore-instances', currentHouseholdId] });
              queryClient.invalidateQueries({ queryKey: ['household-weekly-chore-instances', currentHouseholdId] });
              queryClient.invalidateQueries({ queryKey: ['current-week-chore-instances', currentHouseholdId] });
            }
          } else {
            console.log('No instances generated for current week');
          }
          
          const strategyName = assignmentType === 'auto-weight' ? 'Smart Assignment' :
                              assignmentType === 'single' ? 'Single Member' :
                              assignmentType === 'multiple-all' ? 'All Members' : 'Group Quest';
          
          const message = currentWeekSuccess && instances.length > 0
            ? `"${newChore.title}" has been created! ${instances.length} quest instance${instances.length === 1 ? '' : 's'} for this week ${instances.length === 1 ? 'is' : 'are'} ready, and future weeks will be generated automatically starting ${nextMonday.toLocaleDateString()} using ${strategyName}.`
            : `"${newChore.title}" template created! Future quests will be generated starting ${nextMonday.toLocaleDateString()} using ${strategyName}.`;
          
          Alert.alert('Quest Template Created!', message);
          resetForm();
        },
        onError: (error: any) => {
          console.error('Error creating quest template:', error);
          Alert.alert('Error', 'Failed to create quest template. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error in quest creation process:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  const resetForm = () => {
    setNewChoreName('');
    setNewChoreDesc('');
    setChoreWeight(3);
    setPointValue(10);
    setChoreType('daily');
    setDailyCustomDays(false);
    setDailyDays([0,1,2,3,4,5,6]); // Default all 7 days
    setWeeklyFrequency('every');
    setWeeklyCustomWeeks([1]);
    setMonthlyTiming('early');
    setMonthlyDayType('specific');
    setMonthlyDayValue(1);
    setStartDate(new Date().toISOString().split('T')[0]);
    setAssignmentType('auto-weight');
    setSelectedMembers([]);
    setShowCreateForm(false);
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
          style={[styles.createButton, showCreateForm && styles.createButtonActive]}
          className={`mx-4 mb-6 p-4 rounded-2xl shadow-md transition-all duration-200 ${
            showCreateForm ? 'bg-red-500' : 'bg-primary'
          }`}
          onPress={() => setShowCreateForm(!showCreateForm)}
        >
          <ThemedText style={styles.createButtonText} className="text-white text-center text-lg font-bold">
            {showCreateForm ? '❌ Cancel Quest Creation' : '⚔️ Create New Quest'}
          </ThemedText>
        </TouchableOpacity>

        {/* Create Form */}
        {showCreateForm && (
          <View style={styles.createForm} className="mx-4 mb-6 p-6 bg-card rounded-2xl shadow-lg">
            <ThemedText style={styles.formTitle} className="text-2xl font-bold text-center mb-6">Create New Quest</ThemedText>
            
            {/* Basic Info */}
            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Quest Name</ThemedText>
              <TextInput
                style={styles.input}
                className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-base"
                placeholder="e.g., Take out the trash"
                value={newChoreName}
                onChangeText={setNewChoreName}
                placeholderTextColor={placeholderColor}
              />
            </View>

            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Description / Instructions</ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-base min-h-[80px]"
                placeholder="Detailed instructions for completing this quest..."
                value={newChoreDesc}
                onChangeText={setNewChoreDesc}
                multiline
                numberOfLines={3}
                placeholderTextColor={placeholderColor}
              />
            </View>

            {/* Difficulty & Reward */}
            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-3">Difficulty Level</ThemedText>
              <View style={styles.difficultySelector} className="flex-row gap-2">
                {[
                  { value: 1, label: 'Easy', stars: 1 },
                  { value: 3, label: 'Medium', stars: 2 },
                  { value: 5, label: 'Hard', stars: 3 }
                ].map((difficulty) => (
                  <TouchableOpacity
                    key={difficulty.value}
                    style={[
                      styles.difficultyButton,
                      choreWeight === difficulty.value && styles.difficultyButtonSelected
                    ]}
                    className={`flex-1 p-3 rounded-xl border-2 items-center ${
                      choreWeight === difficulty.value 
                        ? 'bg-success border-success' 
                        : 'bg-gray-50 border-gray-200'
                    }`}
                    onPress={() => {
                      setChoreWeight(difficulty.value);
                      setPointValue(difficulty.value * 10); // Auto-adjust points
                    }}
                  >
                    <ThemedText style={[
                      styles.difficultyText,
                      choreWeight === difficulty.value && styles.difficultyTextSelected
                    ]} className={`text-sm font-semibold ${
                      choreWeight === difficulty.value ? 'text-white' : 'text-gray-700'
                    }`}>
                      {'⭐'.repeat(difficulty.stars)} {difficulty.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Points Rewarded</ThemedText>
              <TextInput
                style={styles.input}
                className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-base"
                placeholder="10"
                value={pointValue.toString()}
                onChangeText={(text) => setPointValue(parseInt(text) || 10)}
                keyboardType="numeric"
                placeholderTextColor={placeholderColor}
              />
            </View>

            {/* Quest Type & Scheduling */}
            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-3">Quest Type</ThemedText>
              <View style={styles.questTypeSelector} className="flex-row flex-wrap gap-3">
                {[
                  { key: 'once', label: 'One-time', icon: '📅' },
                  { key: 'daily', label: 'Daily', icon: '🔄' },
                  { key: 'weekly', label: 'Weekly', icon: '📆' },
                  { key: 'monthly', label: 'Monthly', icon: '🗓️' }
                ].map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    style={[
                      styles.questTypeButton,
                      choreType === type.key && styles.questTypeButtonSelected
                    ]}
                    className={`min-w-[45%] p-3 rounded-xl border-2 items-center ${
                      choreType === type.key 
                        ? 'bg-primary border-primary' 
                        : 'bg-gray-50 border-gray-200'
                    }`}
                    onPress={() => setChoreType(type.key as any)}
                  >
                    <ThemedText style={styles.questTypeIcon} className="text-xl mb-1">{type.icon}</ThemedText>
                    <ThemedText style={[
                      styles.questTypeText,
                      choreType === type.key && styles.questTypeTextSelected
                    ]} className={`text-sm font-medium ${
                      choreType === type.key ? 'text-white' : 'text-gray-700'
                    }`}>
                      {type.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Daily Custom Days */}
            {choreType === 'daily' && (
              <View style={styles.inputContainer}>
                <View style={styles.toggleRow}>
                  <ThemedText style={styles.inputLabel}>Custom Days</ThemedText>
                  <TouchableOpacity
                    style={[styles.toggle, dailyCustomDays && styles.toggleActive]}
                    onPress={() => setDailyCustomDays(!dailyCustomDays)}
                  >
                    <ThemedText style={[styles.toggleText, dailyCustomDays && styles.toggleTextActive]}>
                      {dailyCustomDays ? '✅ Yes' : '❌ No'}
                    </ThemedText>
                  </TouchableOpacity>
                </View>
                
                {dailyCustomDays && (
                  <>
                    <ThemedText style={styles.inputHint}>Select which days this quest repeats</ThemedText>
                    <View style={styles.weekdaySelector}>
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.weekdayButton,
                            dailyDays.includes(index) && styles.weekdayButtonSelected
                          ]}
                          onPress={() => {
                            if (dailyDays.includes(index)) {
                              setDailyDays(dailyDays.filter((d: number) => d !== index));
                            } else {
                              setDailyDays([...dailyDays, index]);
                            }
                          }}
                        >
                          <ThemedText style={[
                            styles.weekdayText,
                            dailyDays.includes(index) && styles.weekdayTextSelected
                          ]}>
                            {day}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}

            {/* Weekly Frequency Selection */}
            {choreType === 'weekly' && (
              <View style={styles.inputContainer}>
                <ThemedText style={styles.inputLabel}>Weekly Frequency</ThemedText>
                <ThemedText style={styles.inputHint}>How often should this quest appear? (Kids can complete anytime during the week)</ThemedText>
                <View style={styles.weeklyFrequencySelector}>
                  {[
                    { key: 'every', label: 'Every Week', desc: 'Appears every week' },
                    { key: 'every_other', label: 'Every Other Week', desc: 'Every 2 weeks' },
                    { key: 'every_third', label: 'Every 3rd Week', desc: 'Every 3 weeks' },
                    { key: 'custom', label: 'Custom Weeks', desc: 'Specific weeks of month' }
                  ].map((freq) => (
                    <TouchableOpacity
                      key={freq.key}
                      style={[
                        styles.frequencyButton,
                        weeklyFrequency === freq.key && styles.frequencyButtonSelected
                      ]}
                      onPress={() => setWeeklyFrequency(freq.key as any)}
                    >
                      <ThemedText style={[
                        styles.frequencyButtonText,
                        weeklyFrequency === freq.key && styles.frequencyButtonTextSelected
                      ]}>
                        {freq.label}
                      </ThemedText>
                      <ThemedText style={styles.inputHint}>{freq.desc}</ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
                
                {weeklyFrequency === 'custom' && (
                  <>
                    <ThemedText style={styles.inputLabel}>Select Weeks of Month</ThemedText>
                    <View style={styles.weekSelector}>
                      {[1, 2, 3, 4].map((week) => (
                        <TouchableOpacity
                          key={week}
                          style={[
                            styles.weekButton,
                            weeklyCustomWeeks.includes(week) && styles.weekButtonSelected
                          ]}
                          onPress={() => {
                            if (weeklyCustomWeeks.includes(week)) {
                              setWeeklyCustomWeeks(weeklyCustomWeeks.filter((w: number) => w !== week));
                            } else {
                              setWeeklyCustomWeeks([...weeklyCustomWeeks, week]);
                            }
                          }}
                        >
                          <ThemedText style={[
                            styles.weekText,
                            weeklyCustomWeeks.includes(week) && styles.weekTextSelected
                          ]}>
                            Week {week}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}

            {/* Monthly Configuration */}
            {choreType === 'monthly' && (
              <View style={styles.inputContainer}>
                <ThemedText style={styles.inputLabel}>Monthly Timing</ThemedText>
                <View style={styles.monthlyTimingSelector}>
                  {[
                    { key: 'early', label: 'Early', desc: 'Days 1-10 of month' },
                    { key: 'mid', label: 'Mid', desc: 'Days 11-20 of month' },
                    { key: 'late', label: 'Late', desc: 'Days 21-31 of month' }
                  ].map((timing) => (
                    <TouchableOpacity
                      key={timing.key}
                      style={[
                        styles.timingButton,
                        monthlyTiming === timing.key && styles.timingButtonSelected
                      ]}
                      onPress={() => setMonthlyTiming(timing.key as any)}
                    >
                      <ThemedText style={[
                        styles.timingText,
                        monthlyTiming === timing.key && styles.timingTextSelected
                      ]}>
                        {timing.label}
                      </ThemedText>
                      <ThemedText style={styles.inputHint}>{timing.desc}</ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>

                <ThemedText style={styles.inputLabel}>Day Type</ThemedText>
                <View style={styles.dayTypeSelector}>
                  <TouchableOpacity
                    style={[
                      styles.dayTypeButton,
                      monthlyDayType === 'specific' && styles.dayTypeButtonSelected
                    ]}
                    onPress={() => setMonthlyDayType('specific')}
                  >
                    <ThemedText style={[
                      styles.dayTypeText,
                      monthlyDayType === 'specific' && styles.dayTypeTextSelected
                    ]}>
                      Specific Date
                    </ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.dayTypeButton,
                      monthlyDayType === 'weekday' && styles.dayTypeButtonSelected
                    ]}
                    onPress={() => setMonthlyDayType('weekday')}
                  >
                    <ThemedText style={[
                      styles.dayTypeText,
                      monthlyDayType === 'weekday' && styles.dayTypeTextSelected
                    ]}>
                      Day of Week
                    </ThemedText>
                  </TouchableOpacity>
                </View>

                {monthlyDayType === 'specific' ? (
                  <View>
                    <ThemedText style={styles.inputLabel}>Day of Month</ThemedText>
                    <TextInput
                      style={styles.input}
                      placeholder="1"
                      value={monthlyDayValue.toString()}
                      onChangeText={(text) => setMonthlyDayValue(Math.max(1, Math.min(31, parseInt(text) || 1)))}
                      keyboardType="numeric"
                      placeholderTextColor={placeholderColor}
                    />
                    <ThemedText style={styles.inputHint}>Enter a day between 1-31</ThemedText>
                  </View>
                ) : (
                  <View>
                    <ThemedText style={styles.inputLabel}>Select Weekday</ThemedText>
                    <View style={styles.weekdaySelector}>
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.weekdayButton,
                            monthlyDayValue === index && styles.weekdayButtonSelected
                          ]}
                          onPress={() => setMonthlyDayValue(index)}
                        >
                          <ThemedText style={[
                            styles.weekdayText,
                            monthlyDayValue === index && styles.weekdayTextSelected
                          ]}>
                            {day}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <ThemedText style={styles.inputHint}>
                      Example: "Early" + "Sunday" = First Sunday of the month
                    </ThemedText>
                  </View>
                )}
              </View>
            )}

            {/* Assignment Type */}
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Assignment Strategy</ThemedText>
              <View style={styles.assignmentTypeSelector}>
                {[
                  { key: 'auto-weight', label: '⚖️ Smart Assignment', desc: 'Randomly selects from eligible members' },
                  { key: 'single', label: '👤 Single Person', desc: 'Assign to one person' },
                  { key: 'multiple-all', label: '👥 Everyone Must Do', desc: 'All selected members' },
                  { key: 'multiple-one', label: '🎯 First Come, First Serve', desc: 'Anyone from group can complete' }
                ].map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    style={[
                      styles.assignmentTypeButton,
                      assignmentType === type.key && styles.assignmentTypeButtonSelected
                    ]}
                    onPress={() => setAssignmentType(type.key as any)}
                  >
                    <ThemedText style={[
                      styles.assignmentTypeLabel,
                      assignmentType === type.key && styles.assignmentTypeLabelSelected
                    ]}>
                      {type.label}
                    </ThemedText>
                    <ThemedText style={[
                      styles.assignmentTypeDesc,
                      assignmentType === type.key && styles.assignmentTypeDescSelected
                    ]}>
                      {type.desc}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Smart Assignment Preview */}
              {assignmentType === 'auto-weight' && (
                <View style={styles.smartAssignmentPreview}>
                  <ThemedText style={styles.smartAssignmentTitle}>
                    🎲 Smart Assignment:
                  </ThemedText>
                  <ThemedText style={styles.smartAssignmentText}>
                    Will randomly select from the eligible members you choose below
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Member Selection (for all assignment types) */}
            <View style={styles.inputContainer}>
                <ThemedText style={styles.inputLabel}>
                  {assignmentType === 'auto-weight' ? 'Select Eligible Members (random selection)' :
                   assignmentType === 'single' ? 'Select Member' : 'Select Members'}
                </ThemedText>
                <View style={styles.memberSelector}>
                  {profiles.filter((m: any) => m.profile_type === 'kid').map((member: any) => {
                    const workload = memberWorkloads[member.id] || 0;
                    const workloadLevel = workload === 0 ? 'light' : workload <= 3 ? 'medium' : 'heavy';
                    
                    return (
                      <TouchableOpacity
                        key={member.id}
                        style={[
                          styles.memberButton,
                          selectedMembers.includes(member.id) && styles.memberButtonSelected
                        ]}
                        onPress={() => {
                          if (assignmentType === 'single') {
                            setSelectedMembers([member.id]);
                          } else {
                            if (selectedMembers.includes(member.id)) {
                              setSelectedMembers(selectedMembers.filter(id => id !== member.id));
                            } else {
                              setSelectedMembers([...selectedMembers, member.id]);
                            }
                          }
                        }}
                      >
                        <View style={styles.memberButtonContent}>
                          <ThemedText style={[
                            styles.memberButtonText,
                            selectedMembers.includes(member.id) && styles.memberButtonTextSelected
                          ]}>
                            {member.avatar_emoji} {member.display_name}
                          </ThemedText>
                          <View style={styles.workloadIndicator}>
                            <ThemedText style={[
                              styles.workloadText,
                              selectedMembers.includes(member.id) && styles.workloadTextSelected
                            ]}>
                              {workload === 0 ? '✨' : workloadLevel === 'medium' ? '⚡' : '🔥'} {workload}
                            </ThemedText>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <ThemedText style={styles.inputHint}>
                  Numbers show current workload (sum of quest difficulty)
                </ThemedText>
              </View>

            <TouchableOpacity 
              style={[styles.submitButton, createChoreMutation.isPending && styles.submitButtonDisabled]}
              onPress={handleCreateChore}
              disabled={createChoreMutation.isPending}
            >
              <ThemedText style={styles.submitButtonText}>
                {createChoreMutation.isPending ? 'Creating Quest...' : 'Create Quest'}
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Existing Quests */}
        <View style={styles.questsSection}>
          <ThemedText style={styles.sectionTitle}>⚔️ Active Quests</ThemedText>
          
          {choresLoading ? (
            <View style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading chores...</ThemedText>
            </View>
          ) : householdChores.length === 0 ? (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>No chores created yet. Create your first chore!</ThemedText>
            </View>
          ) : (
            householdChores.map((chore: any) => (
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
          ))
          )}
        </View>

        {/* Daily Chore Instances */}
        <View style={styles.questsSection} className="mx-4 mb-6">
          <ThemedText style={styles.sectionTitle} className="text-xl font-bold mb-4">📅 Daily Quest Assignments</ThemedText>
          
          {/* Day Navigation */}
          <View style={styles.dayNavigation} className="flex-row justify-between mb-4 bg-card p-2 rounded-2xl shadow-sm">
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
                  className={`flex-1 p-3 mx-1 rounded-xl items-center transition-all duration-200 ${
                    isSelected 
                      ? 'bg-primary shadow-md transform scale-105' 
                      : isToday 
                        ? 'bg-success/20 border border-success' 
                        : 'bg-gray-50'
                  }`}
                  onPress={() => {
                    setSelectedDate(targetDate);
                    setSelectedDateString(targetDate.toISOString().split('T')[0]);
                  }}
                >
                  <ThemedText style={[
                    styles.dayButtonText,
                    isSelected && styles.dayButtonTextSelected,
                    isToday && styles.dayButtonTextToday
                  ]} className={`text-xs font-semibold mb-1 ${
                    isSelected 
                      ? 'text-white' 
                      : isToday 
                        ? 'text-success' 
                        : 'text-gray-600'
                  }`}>
                    {dayName}
                  </ThemedText>
                  <ThemedText style={[
                    styles.dayButtonDate,
                    isSelected && styles.dayButtonDateSelected,
                    isToday && styles.dayButtonDateToday
                  ]} className={`text-lg font-bold ${
                    isSelected 
                      ? 'text-white' 
                      : isToday 
                        ? 'text-success' 
                        : 'text-gray-800'
                  }`}>
                    {targetDate.getDate()}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </View>
          
          <ThemedText style={styles.sectionSubtitle} className="text-sm text-gray-600 mb-4">
            All household members' chores for {selectedDate.toLocaleDateString('en-US', { 
              weekday: 'long', 
              month: 'short', 
              day: 'numeric' 
            })}
          </ThemedText>
          
          {dailyInstancesLoading ? (
            <View style={styles.loadingContainer} className="p-8 items-center">
              <ThemedText style={styles.loadingText} className="text-gray-500">Loading assignments...</ThemedText>
            </View>
          ) : dailyChoreInstances.filter((instance: any) => !instance.week_identifier).length === 0 ? (
            <View style={styles.emptyState} className="p-8 items-center bg-card rounded-2xl">
              <ThemedText style={styles.emptyText} className="text-gray-500 text-center">No chores assigned for this day.</ThemedText>
            </View>
          ) : (
            dailyChoreInstances
              .filter((instance: any) => !instance.week_identifier)
              .map((instance: any) => (
              <View key={instance.id} style={styles.choreInstanceCard} className="bg-card rounded-2xl p-4 mb-3 shadow-sm border border-gray-100">
                <View style={styles.choreHeader} className="flex-row justify-between items-start mb-3">
                  <View style={styles.choreInfo} className="flex-1">
                    <View style={styles.choreNameRow} className="flex-row justify-between items-center mb-2">
                      <ThemedText style={styles.choreName} className="text-lg font-semibold flex-1 mr-3">
                        {instance.chores?.title || 'Untitled Chore'}
                      </ThemedText>
                      <View style={[
                        styles.statusBadge,
                        instance.status === 'completed' ? styles.statusCompleted :
                        instance.status === 'pending' ? styles.statusPending :
                        styles.statusOverdue
                      ]} className={`px-3 py-1 rounded-full ${
                        instance.status === 'completed' 
                          ? 'bg-success' 
                          : instance.status === 'pending' 
                            ? 'bg-orange-500' 
                            : 'bg-red-500'
                      }`}>
                        <ThemedText style={styles.statusText} className="text-white text-xs font-semibold">
                          {instance.status.charAt(0).toUpperCase() + instance.status.slice(1)}
                        </ThemedText>
                      </View>
                    </View>
                    
                    <View style={styles.assignmentInfo} className="space-y-1">
                      <ThemedText style={styles.assigneeText} className="text-sm text-gray-600">
                        👤 Assigned to: {instance.assigned_to_profile?.display_name || 'Unknown'}
                      </ThemedText>
                      {instance.status === 'completed' && instance.completed_by_profile && (
                        <ThemedText style={styles.completedByText} className="text-sm text-success">
                          ✅ Completed by: {instance.completed_by_profile.display_name}
                        </ThemedText>
                      )}
                      {instance.completed_at && (
                        <ThemedText style={styles.completedAtText} className="text-xs text-gray-500">
                          🕒 Completed: {new Date(instance.completed_at).toLocaleTimeString()}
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
                        📅 {instance.chores?.chore_type || 'daily'}
                      </ThemedText>
                      {instance.chores?.assignment_strategy === 'all' && (
                        <ThemedText style={styles.groupIndicator}>
                          👥 Group Chore
                        </ThemedText>
                      )}
                      <ThemedText style={styles.chorePoints}>
                        ⭐ {instance.chores?.point_value || 0} points
                      </ThemedText>
                      {instance.points_awarded > 0 && (
                        <ThemedText style={styles.pointsAwarded}>
                          🏆 Earned: {instance.points_awarded} points
                        </ThemedText>
                      )}
                      <ThemedText style={styles.choreDifficulty}>
                        Difficulty: {renderDifficultyStars(instance.chores?.weight)}
                      </ThemedText>
                    </View>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Weekly Chore Instances */}
        <View style={styles.questsSection}>
          <ThemedText style={styles.sectionTitle}>🗓️ Weekly Quest Assignments</ThemedText>
          <ThemedText style={styles.sectionSubtitle}>
            All household members' weekly chores for this week
          </ThemedText>
          
          {weeklyInstancesLoading ? (
            <View style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading weekly assignments...</ThemedText>
            </View>
          ) : weeklyChoreInstances.length === 0 ? (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>No weekly chores assigned.</ThemedText>
            </View>
          ) : (
            weeklyChoreInstances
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
                          <ThemedText style={styles.statusText}>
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
                        {instance.completed_at && (
                          <ThemedText style={styles.completedAtText}>
                            🕒 Completed: {new Date(instance.completed_at).toLocaleTimeString()}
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
                        {instance.points_awarded > 0 && (
                          <ThemedText style={styles.pointsAwarded}>
                            🏆 Earned: {instance.points_awarded} points
                          </ThemedText>
                        )}
                        <ThemedText style={styles.choreDifficulty}>
                          Difficulty: {renderDifficultyStars(instance.chores?.weight)}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </View>
              ))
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
  choreCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    marginHorizontal: 4,
    shadowColor: colors.textColor,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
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
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.textMuted,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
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
    backgroundColor: '#d4edda',
  },
  statusPending: {
    backgroundColor: '#fff3cd',
  },
  statusOverdue: {
    backgroundColor: '#f8d7da',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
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
    color: '#495057',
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
    flex: 1,
    alignItems: 'center',
    padding: 8,
    marginHorizontal: 2,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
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
    fontSize: 12,
    fontWeight: '600',
    color: colors.textColor,
  },
  dayButtonTextSelected: {
    color: 'white',
  },
  dayButtonTextToday: {
    color: '#856404',
  },
  dayButtonDate: {
    fontSize: 10,
    color: '#6c757d',
    marginTop: 2,
  },
  dayButtonDateSelected: {
    color: 'white',
  },
  dayButtonDateToday: {
    color: '#856404',
  },
});
