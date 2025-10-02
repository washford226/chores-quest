import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useCreateChore } from '../../lib/queries';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { generateCurrentWeekInstances } from '../../lib/utils/choreUtils';

export default function CreateQuestScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const router = useRouter();
  const queryClient = useQueryClient();
  
  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const borderColor = useThemeColor('border');
  const successColor = useThemeColor('success');
  const errorColor = useThemeColor('error');

  // State
  const [profiles, setProfiles] = useState<any[]>([]);
  const [memberWorkloads, setMemberWorkloads] = useState<{ [key: string]: number }>({});

  // Enhanced form state
  const [newChoreName, setNewChoreName] = useState('');
  const [newChoreDesc, setNewChoreDesc] = useState('');
  const [choreDifficulty, setChoreDifficulty] = useState<number>(3); // Difficulty level: Easy(1), Medium(3), Hard(5)
  const [smartAssignmentWeight, setSmartAssignmentWeight] = useState<number>(3); // Weight for smart assignment (1-10)
  const [pointValue, setPointValue] = useState<number>(10); // Points rewarded
  const [choreType, setChoreType] = useState<'once' | 'daily' | 'weekly' | 'monthly'>('daily');

  // Daily recurrence settings
  const [dailyCustomDays, setDailyCustomDays] = useState<boolean>(false);
  const [dailyDays, setDailyDays] = useState<number[]>([0,1,2,3,4,5,6]); // Default all 7 days (Sun=0, Mon=1, ... Sat=6)

  // Weekly recurrence settings
  const [weeklyFrequency, setWeeklyFrequency] = useState<'every' | 'every_other' | 'every_third' | 'custom'>('every');
  const [weeklyCustomWeeks, setWeeklyCustomWeeks] = useState<number[]>([1]); // Week 1 of month

  // Monthly recurrence settings
  const [monthlyTiming, setMonthlyTiming] = useState<'early' | 'mid' | 'late'>('early');
  const [monthlyDayType, setMonthlyDayType] = useState<'specific' | 'weekday'>('specific');
  const [monthlyDayValue, setMonthlyDayValue] = useState<number>(1); // Day number or weekday

  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [assignmentType, setAssignmentType] = useState<'single' | 'multiple-all' | 'multiple-one' | 'auto-weight'>('auto-weight');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  // Hooks
  const createChoreMutation = useCreateChore();

  useEffect(() => {
    loadHouseholdProfiles();
    loadMemberWorkloads();
  }, [currentHouseholdId]);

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

  const loadMemberWorkloads = async () => {
    if (!currentHouseholdId) return;

    try {
      const { data: chores, error } = await supabase
        .from('chores')
        .select('*')
        .eq('household_id', currentHouseholdId)
        .eq('active', true);

      if (error) throw error;

      const workloads: { [key: string]: number } = {};
      
      for (const profile of profiles) {
        let totalWorkload = 0;
        
        for (const chore of chores || []) {
          if (chore.assignment_strategy === 'single' || chore.assignment_strategy === 'all') {
            totalWorkload += chore.smart_assignment_weight || chore.difficulty || 3;
          }
        }
        
        workloads[profile.id] = totalWorkload;
      }
      
      setMemberWorkloads(workloads);
    } catch (error) {
      console.error('Error loading member workloads:', error);
    }
  };

  const handleCreateChore = async () => {
    if (!newChoreName.trim()) {
      Alert.alert('Error', 'Please enter a quest name');
      return;
    }

    if (!currentHouseholdId || !activeProfile?.id) {
      Alert.alert('Error', 'No active household or profile');
      return;
    }

    if (selectedMembers.length === 0) {
      Alert.alert('Error', 'Please select at least one family member');
      return;
    }

    try {
      // Map assignment type to strategy
      let strategy: 'smart' | 'single' | 'group' | 'all';
      switch (assignmentType) {
        case 'auto-weight':
          strategy = 'smart';
          break;
        case 'single':
          strategy = 'single';
          break;
        case 'multiple-all':
          strategy = 'all';
          break;
        case 'multiple-one':
          strategy = 'group';
          break;
        default:
          strategy = 'smart';
      }

      const choreData = {
        household_id: currentHouseholdId,
        title: newChoreName.trim(),
        description: newChoreDesc.trim() || undefined,
        chore_type: choreType,
        difficulty: choreDifficulty,
        smart_assignment_weight: smartAssignmentWeight,
        point_value: pointValue,
        active: true,
        created_by: activeProfile.id,
        assignment_strategy: strategy,
        // Daily settings
        daily_custom_days: choreType === 'daily' ? dailyCustomDays : false,
        daily_days: choreType === 'daily' && dailyCustomDays ? dailyDays : undefined,
        // Weekly settings
        weekly_frequency: (choreType === 'weekly' ? weeklyFrequency : 'every') as 'every' | 'every_other' | 'every_third' | 'custom',
        weekly_custom_weeks: choreType === 'weekly' && weeklyFrequency === 'custom' ? weeklyCustomWeeks : undefined,
        // Monthly settings
        monthly_timing: (choreType === 'monthly' ? monthlyTiming : '') as 'early' | 'mid' | 'late' | '',
        monthly_day_type: (choreType === 'monthly' ? monthlyDayType : '') as 'specific' | 'weekday' | '',
        monthly_day_value: choreType === 'monthly' ? monthlyDayValue : undefined,
      };

      const newChore = await createChoreMutation.mutateAsync(choreData);

      // Generate current week instances for all assignment strategies
      try {
        let actualSelectedMembers = selectedMembers;
        
        // For smart assignment, randomly select one from the eligible members
        if (strategy === 'smart' && selectedMembers.length > 1) {
          const randomIndex = Math.floor(Math.random() * selectedMembers.length);
          const randomlySelectedMember = selectedMembers[randomIndex];
          actualSelectedMembers = [randomlySelectedMember];
        }

        // Generate current week instances using the utility
        const instancesData = generateCurrentWeekInstances(
          newChore,
          strategy,
          actualSelectedMembers
        );
        
        // Insert the instances into the database
        if (instancesData.length > 0) {
          const { error: instancesError } = await supabase
            .from('chore_instances')
            .insert(instancesData);
            
          if (instancesError) {
            throw instancesError;
          }
          
          // Invalidate relevant query caches to refresh the UI
          queryClient.invalidateQueries({ queryKey: ['current-week-chore-instances'] });
          queryClient.invalidateQueries({ queryKey: ['current-week-all-chore-instances'] });
          queryClient.invalidateQueries({ queryKey: ['household-chore-instances'] });
          queryClient.invalidateQueries({ queryKey: ['my-chore-instances'] });
        }
        
      } catch (instanceError) {
        console.error('Error generating chore instances:', instanceError);
        Alert.alert('Warning', 'Chore created but failed to generate this week\'s instances. They will be generated automatically later.');
      }

      // Reset form
      setNewChoreName('');
      setNewChoreDesc('');
      setChoreDifficulty(3);
      setSmartAssignmentWeight(3);
      setPointValue(10);
      setChoreType('daily');
      setDailyCustomDays(false);
      setDailyDays([0,1,2,3,4,5,6]);
      setWeeklyFrequency('every');
      setWeeklyCustomWeeks([1]);
      setMonthlyTiming('early');
      setMonthlyDayType('specific');
      setMonthlyDayValue(1);
      setAssignmentType('auto-weight');
      setSelectedMembers([]);

      Alert.alert('Success', 'Quest created successfully!', [
        { text: 'Create Another', style: 'default' },
        { text: 'Go Back', style: 'cancel', onPress: () => router.back() }
      ]);
    } catch (error) {
      console.error('Error creating chore:', error);
      Alert.alert('Error', 'Failed to create quest. Please try again.');
    }
  };

  // Create dynamic styles
  const styles = createStyles({
    primaryColor,
    backgroundColor,
    backgroundCard,
    textColor,
    textSecondary,
    borderColor,
    successColor,
    errorColor,
  });

  return (
    <ThemedBackground>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ScrollView style={{ flex: 1 }}>
          {/* Header */}
          <View className="px-4 pt-6 pb-4">
            <View className="flex-row items-center justify-between mb-4">
              <TouchableOpacity
                onPress={() => router.back()}
                className="p-2 rounded-xl bg-card"
              >
                <ThemedText className="text-2xl">←</ThemedText>
              </TouchableOpacity>
              <ThemedText className="text-2xl font-bold">⚔️ Create New Quest</ThemedText>
              <View className="w-10" />
            </View>
          </View>

          {/* Create Form */}
          <View style={styles.createForm} className="mx-4 mb-6 p-6 bg-card rounded-2xl shadow-lg">
            
            {/* Basic Info */}
            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Quest Name</ThemedText>
              <TextInput
                style={[styles.textInput, { color: textColor, borderColor: borderColor }]}
                value={newChoreName}
                onChangeText={setNewChoreName}
                placeholder="Enter quest name..."
                placeholderTextColor={textSecondary}
                className="border rounded-xl p-3 text-base"
              />
            </View>

            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Description (Optional)</ThemedText>
              <TextInput
                style={[styles.textInput, { color: textColor, borderColor: borderColor, height: 80, textAlignVertical: 'top' }]}
                value={newChoreDesc}
                onChangeText={setNewChoreDesc}
                placeholder="Describe the quest..."
                placeholderTextColor={textSecondary}
                multiline
                numberOfLines={3}
                className="border rounded-xl p-3 text-base"
              />
            </View>

            {/* Difficulty & Weight */}
            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">
                Difficulty Level (User-Facing): {choreDifficulty === 1 ? 'Easy ⭐' : choreDifficulty === 3 ? 'Medium ⭐⭐⭐' : 'Hard ⭐⭐⭐⭐⭐'}
              </ThemedText>
              <View style={styles.difficultySelector} className="flex-row justify-between">
                {[1, 3, 5].map((diff) => (
                  <TouchableOpacity
                    key={diff}
                    style={[
                      styles.difficultyButton,
                      choreDifficulty === diff && styles.difficultyButtonSelected
                    ]}
                    onPress={() => setChoreDifficulty(diff)}
                    className={`flex-1 mx-1 p-3 rounded-xl border ${choreDifficulty === diff ? 'bg-primary' : 'bg-card'}`}
                  >
                    <ThemedText style={[
                      styles.difficultyText,
                      choreDifficulty === diff && styles.difficultyTextSelected
                    ]} className="text-center font-semibold">
                      {diff === 1 ? 'Easy ⭐' : diff === 3 ? 'Medium ⭐⭐⭐' : 'Hard ⭐⭐⭐⭐⭐'}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
              <ThemedText style={styles.inputHint} className="text-sm text-secondary mt-2">
                This is what kids see - how challenging the quest feels
              </ThemedText>
            </View>

            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Point Reward</ThemedText>
              <TextInput
                style={[styles.textInput, { color: textColor, borderColor: borderColor }]}
                value={pointValue.toString()}
                onChangeText={(text) => setPointValue(parseInt(text) || 0)}
                placeholder="Points awarded..."
                placeholderTextColor={textSecondary}
                keyboardType="numeric"
                className="border rounded-xl p-3 text-base"
              />
            </View>

            {/* Quest Type */}
            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Quest Type</ThemedText>
              <View style={styles.questTypeSelector} className="flex-row flex-wrap">
                {[
                  { key: 'once', label: '🎯 One-Time', desc: 'Complete once and done' },
                  { key: 'daily', label: '📅 Daily', desc: 'Repeats every day' },
                  { key: 'weekly', label: '📝 Weekly', desc: 'Repeats every week' },
                  { key: 'monthly', label: '📆 Monthly', desc: 'Repeats every month' }
                ].map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    style={[
                      styles.questTypeButton,
                      choreType === type.key && styles.questTypeButtonSelected
                    ]}
                    onPress={() => setChoreType(type.key as any)}
                    className={`w-1/2 p-3 mb-2 border rounded-xl ${choreType === type.key ? 'bg-primary' : 'bg-card'}`}
                  >
                    <ThemedText style={[
                      styles.questTypeLabel,
                      choreType === type.key && styles.questTypeLabelSelected
                    ]} className="text-center font-semibold">
                      {type.label}
                    </ThemedText>
                    <ThemedText style={[
                      styles.questTypeDesc,
                      choreType === type.key && styles.questTypeDescSelected
                    ]} className="text-center text-xs mt-1">
                      {type.desc}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Daily Recurrence Settings */}
            {choreType === 'daily' && (
              <View style={styles.inputContainer} className="mb-4">
                <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Daily Settings</ThemedText>
                
                <TouchableOpacity
                  style={styles.customDaysToggle}
                  onPress={() => setDailyCustomDays(!dailyCustomDays)}
                  className="flex-row items-center mb-3"
                >
                  <View style={{ borderColor: textColor }} className={`w-5 h-5 rounded border-2 mr-2 ${dailyCustomDays ? 'bg-primary border-primary' : 'bg-card'}`}>
                    {dailyCustomDays && <ThemedText className="text-white text-center text-xs">✓</ThemedText>}
                  </View>
                  <ThemedText>Custom days of the week</ThemedText>
                </TouchableOpacity>

                {dailyCustomDays && (
                  <View>
                    <View style={styles.weekdaySelector} className="flex-row flex-wrap">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.weekdayButton,
                            dailyDays.includes(index) && styles.weekdayButtonSelected
                          ]}
                          onPress={() => {
                            if (dailyDays.includes(index)) {
                              setDailyDays(dailyDays.filter(d => d !== index));
                            } else {
                              setDailyDays([...dailyDays, index]);
                            }
                          }}
                          className={`m-1 px-3 py-2 rounded-full border ${dailyDays.includes(index) ? 'bg-primary' : 'bg-card'}`}
                        >
                          <ThemedText style={[
                            styles.weekdayText,
                            dailyDays.includes(index) && styles.weekdayTextSelected
                          ]} className="text-center font-semibold">
                            {day}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <ThemedText style={styles.inputHint} className="text-sm text-secondary mt-2">
                      Select which days of the week this quest should be available
                    </ThemedText>
                  </View>
                )}
              </View>
            )}

            {/* Weekly Recurrence Settings */}
            {choreType === 'weekly' && (
              <View style={styles.inputContainer} className="mb-4">
                <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Weekly Settings</ThemedText>
                
                <View style={styles.weeklyFrequencySelector} className="mb-3">
                  {[
                    { key: 'every', label: 'Every week' },
                    { key: 'every_other', label: 'Every other week' },
                    { key: 'every_third', label: 'Every third week' },
                    { key: 'custom', label: 'Specific weeks of month' }
                  ].map((freq) => (
                    <TouchableOpacity
                      key={freq.key}
                      style={[
                        styles.weeklyFrequencyButton,
                        weeklyFrequency === freq.key && styles.weeklyFrequencyButtonSelected
                      ]}
                      onPress={() => setWeeklyFrequency(freq.key as any)}
                      className={`p-3 mb-2 rounded-xl border ${weeklyFrequency === freq.key ? 'bg-primary' : 'bg-card'}`}
                    >
                      <ThemedText style={[
                        styles.weeklyFrequencyText,
                        weeklyFrequency === freq.key && styles.weeklyFrequencyTextSelected
                      ]} className="text-center font-semibold">
                        {freq.label}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>

                {weeklyFrequency === 'custom' && (
                  <View>
                    <ThemedText className="text-sm font-semibold mb-2">Weeks of the month:</ThemedText>
                    <View style={styles.customWeeksSelector} className="flex-row">
                      {[1, 2, 3, 4].map((week) => (
                        <TouchableOpacity
                          key={week}
                          style={[
                            styles.customWeekButton,
                            weeklyCustomWeeks.includes(week) && styles.customWeekButtonSelected
                          ]}
                          onPress={() => {
                            if (weeklyCustomWeeks.includes(week)) {
                              setWeeklyCustomWeeks(weeklyCustomWeeks.filter(w => w !== week));
                            } else {
                              setWeeklyCustomWeeks([...weeklyCustomWeeks, week]);
                            }
                          }}
                          className={`flex-1 mx-1 p-3 rounded-xl border ${weeklyCustomWeeks.includes(week) ? 'bg-primary' : 'bg-card'}`}
                        >
                          <ThemedText style={[
                            styles.customWeekText,
                            weeklyCustomWeeks.includes(week) && styles.customWeekTextSelected
                          ]} className="text-center font-semibold">
                            Week {week}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Monthly Recurrence Settings */}
            {choreType === 'monthly' && (
              <View style={styles.inputContainer} className="mb-4">
                <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Monthly Settings</ThemedText>
                
                <View className="mb-3">
                  <ThemedText className="text-sm font-semibold mb-2">Part of month:</ThemedText>
                  <View style={styles.monthlyTimingSelector} className="flex-row">
                    {[
                      { key: 'early', label: 'Early (1st-10th)' },
                      { key: 'mid', label: 'Mid (11th-20th)' },
                      { key: 'late', label: 'Late (21st-end)' }
                    ].map((timing) => (
                      <TouchableOpacity
                        key={timing.key}
                        style={[
                          styles.monthlyTimingButton,
                          monthlyTiming === timing.key && styles.monthlyTimingButtonSelected
                        ]}
                        onPress={() => setMonthlyTiming(timing.key as any)}
                        className={`flex-1 mx-1 p-3 rounded-xl border ${monthlyTiming === timing.key ? 'bg-primary' : 'bg-card'}`}
                      >
                        <ThemedText style={[
                          styles.monthlyTimingText,
                          monthlyTiming === timing.key && styles.monthlyTimingTextSelected
                        ]} className="text-center font-semibold text-xs">
                          {timing.label}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View className="mb-3">
                  <ThemedText className="text-sm font-semibold mb-2">Day type:</ThemedText>
                  <View style={styles.monthlyDayTypeSelector} className="flex-row">
                    <TouchableOpacity
                      style={[
                        styles.monthlyDayTypeButton,
                        monthlyDayType === 'specific' && styles.monthlyDayTypeButtonSelected
                      ]}
                      onPress={() => setMonthlyDayType('specific')}
                      className={`flex-1 mx-1 p-3 rounded-xl border ${monthlyDayType === 'specific' ? 'bg-primary' : 'bg-card'}`}
                    >
                      <ThemedText style={[
                        styles.monthlyDayTypeText,
                        monthlyDayType === 'specific' && styles.monthlyDayTypeTextSelected
                      ]} className="text-center font-semibold">
                        Specific Date
                      </ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.monthlyDayTypeButton,
                        monthlyDayType === 'weekday' && styles.monthlyDayTypeButtonSelected
                      ]}
                      onPress={() => setMonthlyDayType('weekday')}
                      className={`flex-1 mx-1 p-3 rounded-xl border ${monthlyDayType === 'weekday' ? 'bg-primary' : 'bg-card'}`}
                    >
                      <ThemedText style={[
                        styles.monthlyDayTypeText,
                        monthlyDayType === 'weekday' && styles.monthlyDayTypeTextSelected
                      ]} className="text-center font-semibold">
                        Day of Week
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                </View>

                {monthlyDayType === 'specific' ? (
                  <View>
                    <ThemedText className="text-sm font-semibold mb-2">Day of month (1-31):</ThemedText>
                    <TextInput
                      style={[styles.textInput, { color: textColor, borderColor: borderColor }]}
                      value={monthlyDayValue.toString()}
                      onChangeText={(text) => setMonthlyDayValue(Math.max(1, Math.min(31, parseInt(text) || 1)))}
                      placeholder="Day of month..."
                      placeholderTextColor={textSecondary}
                      keyboardType="numeric"
                      className="border rounded-xl p-3 text-base"
                    />
                    <ThemedText style={styles.inputHint} className="text-sm text-secondary mt-1">
                      Example: "Early" + "15" = 15th of every month (if in early period)
                    </ThemedText>
                  </View>
                ) : (
                  <View>
                    <ThemedText className="text-sm font-semibold mb-2">Day of the week:</ThemedText>
                    <View style={styles.monthlyWeekdaySelector} className="flex-row flex-wrap">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.weekdayButton,
                            monthlyDayValue === index && styles.weekdayButtonSelected
                          ]}
                          onPress={() => setMonthlyDayValue(index)}
                          className={`m-1 px-3 py-2 rounded-full border ${monthlyDayValue === index ? 'bg-primary' : 'bg-card'}`}
                        >
                          <ThemedText style={[
                            styles.weekdayText,
                            monthlyDayValue === index && styles.weekdayTextSelected
                          ]} className="text-center font-semibold">
                            {day}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <ThemedText style={styles.inputHint} className="text-sm text-secondary mt-1">
                      Example: "Early" + "Sunday" = First Sunday of the month
                    </ThemedText>
                  </View>
                )}
              </View>
            )}

            {/* Assignment Type */}
            <View style={styles.inputContainer} className="mb-4">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">Assignment Strategy</ThemedText>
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
                    className={`p-3 mb-2 rounded-xl border ${assignmentType === type.key ? 'bg-primary' : 'bg-card'}`}
                  >
                    <ThemedText style={[
                      styles.assignmentTypeLabel,
                      assignmentType === type.key && styles.assignmentTypeLabelSelected
                    ]} className="font-semibold">
                      {type.label}
                    </ThemedText>
                    <ThemedText style={[
                      styles.assignmentTypeDesc,
                      assignmentType === type.key && styles.assignmentTypeDescSelected
                    ]} className="text-sm mt-1">
                      {type.desc}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Smart Assignment Weight - Only shown when smart assignment is selected */}
            {assignmentType === 'auto-weight' && (
              <View style={styles.inputContainer} className="mb-4">
                <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">
                  Assignment Weight: {smartAssignmentWeight}/10
                </ThemedText>
                <View style={styles.weightSlider} className="flex-row items-center">
                  <ThemedText className="text-sm font-medium mr-2">Light 1</ThemedText>
                  <View className="flex-1 flex-row justify-between">
                    {[1,2,3,4,5,6,7,8,9,10].map((weight) => (
                      <TouchableOpacity
                        key={weight}
                        style={[
                          styles.weightButton,
                          smartAssignmentWeight === weight && styles.weightButtonSelected
                        ]}
                        onPress={() => setSmartAssignmentWeight(weight)}
                        className={`w-6 h-6 rounded-full border-2 ${smartAssignmentWeight === weight ? 'bg-primary border-primary' : 'bg-card border-border'}`}
                      >
                        <ThemedText style={[
                          styles.weightButtonText,
                          smartAssignmentWeight === weight && styles.weightButtonTextSelected
                        ]} className="text-xs text-center">
                          {weight}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <ThemedText className="text-sm font-medium ml-2">Heavy 10</ThemedText>
                </View>
                <ThemedText style={styles.inputHint} className="text-sm text-secondary mt-2">
                  How much this quest impacts workload distribution for smart assignment
                </ThemedText>
              </View>
            )}

            {/* Member Selection */}
            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-base font-semibold mb-2">
                {assignmentType === 'single' ? 'Select Member' : 'Select Eligible Members'}
              </ThemedText>
              <View style={styles.memberSelector}>
                {profiles.filter(member => member.profile_type === 'kid').map((member) => {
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
                      className={`p-3 mb-2 rounded-xl border ${selectedMembers.includes(member.id) ? 'bg-primary' : 'bg-card'}`}
                    >
                      <View style={styles.memberButtonContent} className="flex-row justify-between items-center">
                        <ThemedText style={[
                          styles.memberButtonText,
                          selectedMembers.includes(member.id) && styles.memberButtonTextSelected
                        ]} className="font-semibold">
                          {member.avatar_emoji} {member.display_name}
                        </ThemedText>
                        <View style={styles.workloadIndicator}>
                          <ThemedText style={[
                            styles.workloadText,
                            selectedMembers.includes(member.id) && styles.workloadTextSelected
                          ]} className="text-sm">
                            {workload === 0 ? '✨' : workloadLevel === 'medium' ? '⚡' : '🔥'} {workload}
                          </ThemedText>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <ThemedText style={styles.inputHint} className="text-sm text-secondary mt-2">
                Numbers show current workload (sum of quest difficulty)
              </ThemedText>
            </View>

            <TouchableOpacity 
              style={[styles.submitButton, createChoreMutation.isPending && styles.submitButtonDisabled]}
              onPress={handleCreateChore}
              disabled={createChoreMutation.isPending}
              className={`p-4 rounded-xl ${createChoreMutation.isPending ? 'bg-muted' : 'bg-success'}`}
            >
              <ThemedText style={styles.submitButtonText} className="text-white text-center font-bold text-lg">
                {createChoreMutation.isPending ? 'Creating Quest...' : '⚔️ Create Quest'}
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

// Styles similar to guild-master but adapted for the dedicated screen
const createStyles = (colors: any) => StyleSheet.create({
  createForm: {
    backgroundColor: colors.backgroundCard,
    borderColor: colors.borderColor,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    color: colors.textColor,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.backgroundColor,
  },
  inputHint: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  difficultySelector: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  difficultyButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  difficultyText: {
    textAlign: 'center',
    fontWeight: '600',
    color: colors.textColor,
  },
  difficultyTextSelected: {
    color: 'white',
  },
  weightSlider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weightButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weightButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  weightButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textColor,
  },
  weightButtonTextSelected: {
    color: 'white',
  },
  questTypeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  questTypeButton: {
    width: '48%',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  questTypeButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  questTypeLabel: {
    textAlign: 'center',
    fontWeight: '600',
    color: colors.textColor,
  },
  questTypeLabelSelected: {
    color: 'white',
  },
  questTypeDesc: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  questTypeDescSelected: {
    color: 'rgba(255,255,255,0.8)',
  },
  customDaysToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  weekdaySelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  weekdayButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  weekdayButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  weekdayText: {
    fontWeight: '600',
    color: colors.textColor,
  },
  weekdayTextSelected: {
    color: 'white',
  },
  weeklyFrequencySelector: {
    gap: 8,
  },
  weeklyFrequencyButton: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  weeklyFrequencyButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  weeklyFrequencyText: {
    textAlign: 'center',
    fontWeight: '600',
    color: colors.textColor,
  },
  weeklyFrequencyTextSelected: {
    color: 'white',
  },
  customWeeksSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  customWeekButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  customWeekButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  customWeekText: {
    textAlign: 'center',
    fontWeight: '600',
    color: colors.textColor,
  },
  customWeekTextSelected: {
    color: 'white',
  },
  monthlyTimingSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  monthlyTimingButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  monthlyTimingButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  monthlyTimingText: {
    textAlign: 'center',
    fontWeight: '600',
    color: colors.textColor,
  },
  monthlyTimingTextSelected: {
    color: 'white',
  },
  monthlyDayTypeSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  monthlyDayTypeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  monthlyDayTypeButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  monthlyDayTypeText: {
    textAlign: 'center',
    fontWeight: '600',
    color: colors.textColor,
  },
  monthlyDayTypeTextSelected: {
    color: 'white',
  },
  monthlyWeekdaySelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  assignmentTypeSelector: {
    gap: 8,
  },
  assignmentTypeButton: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  assignmentTypeButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  assignmentTypeLabel: {
    fontWeight: '600',
    color: colors.textColor,
  },
  assignmentTypeLabelSelected: {
    color: 'white',
  },
  assignmentTypeDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  assignmentTypeDescSelected: {
    color: 'rgba(255,255,255,0.8)',
  },
  memberSelector: {
    gap: 8,
  },
  memberButton: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderColor,
  },
  memberButtonSelected: {
    backgroundColor: colors.primaryColor,
    borderColor: colors.primaryColor,
  },
  memberButtonContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  memberButtonText: {
    fontWeight: '600',
    color: colors.textColor,
  },
  memberButtonTextSelected: {
    color: 'white',
  },
  workloadIndicator: {
    // Style for workload indicator
  },
  workloadText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  workloadTextSelected: {
    color: 'rgba(255,255,255,0.8)',
  },
  submitButton: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.successColor,
  },
  submitButtonDisabled: {
    backgroundColor: colors.textSecondary,
    opacity: 0.6,
  },
  submitButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 18,
  },
});