import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useCreateChore, useDeleteChore, useHouseholdChoreInstances, useHouseholdChores } from '../../lib/queries';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { generateCurrentWeekInstances, getNextMonday } from '../../lib/utils/choreUtils';

export default function GuildMasterScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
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

  // Queries for real data
  const { data: householdChores = [], isLoading: choresLoading } = useHouseholdChores(currentHouseholdId);
  const { data: todaysChoreInstances = [], isLoading: instancesLoading } = useHouseholdChoreInstances(currentHouseholdId);
  const createChoreMutation = useCreateChore();
  const deleteChoreMutation = useDeleteChore();

  useEffect(() => {
    loadHouseholdProfiles();
    loadTodaysCompletions();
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

    if (assignmentType !== 'auto-weight' && selectedMembers.length === 0) {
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
          // Create quest instances for the current week immediately using tested utility
          const instances = generateCurrentWeekInstances(
            {
              id: newChore.id,
              household_id: newChore.household_id,
              chore_type: newChore.chore_type,
              daily_custom_days: newChore.daily_custom_days,
              daily_days: newChore.daily_days,
              title: newChore.title
            },
            assignmentType,
            selectedMembers
          );
          
          let currentWeekSuccess = true;
          if (instances.length > 0) {
            const { error } = await supabase
              .from('chore_instances')
              .insert(instances);
            
            if (error) {
              console.error('Error creating current week instances:', error);
              currentWeekSuccess = false;
            }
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
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.title}>Guild Master</ThemedText>
          <ThemedText style={styles.subtitle}>
            Manage quests for your household
          </ThemedText>
        </View>

        {/* Create New Quest Button */}
        <TouchableOpacity 
          style={styles.createButton}
          onPress={() => setShowCreateForm(!showCreateForm)}
        >
          <ThemedText style={styles.createButtonText}>
            {showCreateForm ? '✕ Cancel' : '+ Create New Quest'}
          </ThemedText>
        </TouchableOpacity>

        {/* Create Form */}
        {showCreateForm && (
          <View style={styles.createForm}>
            <ThemedText style={styles.formTitle}>Create New Quest</ThemedText>
            
            {/* Basic Info */}
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Quest Name</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="e.g., Take out the trash"
                value={newChoreName}
                onChangeText={setNewChoreName}
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Description / Instructions</ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Detailed instructions for completing this quest..."
                value={newChoreDesc}
                onChangeText={setNewChoreDesc}
                multiline
                numberOfLines={3}
                placeholderTextColor="#999"
              />
            </View>

            {/* Difficulty & Reward */}
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Difficulty Level</ThemedText>
              <View style={styles.difficultySelector}>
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
                    onPress={() => {
                      setChoreWeight(difficulty.value);
                      setPointValue(difficulty.value * 10); // Auto-adjust points
                    }}
                  >
                    <ThemedText style={[
                      styles.difficultyText,
                      choreWeight === difficulty.value && styles.difficultyTextSelected
                    ]}>
                      {'⭐'.repeat(difficulty.stars)} {difficulty.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Points Rewarded</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="10"
                value={pointValue.toString()}
                onChangeText={(text) => setPointValue(parseInt(text) || 10)}
                keyboardType="numeric"
                placeholderTextColor="#999"
              />
            </View>

            {/* Quest Type & Scheduling */}
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Quest Type</ThemedText>
              <View style={styles.questTypeSelector}>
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
                    onPress={() => setChoreType(type.key as any)}
                  >
                    <ThemedText style={styles.questTypeIcon}>{type.icon}</ThemedText>
                    <ThemedText style={[
                      styles.questTypeText,
                      choreType === type.key && styles.questTypeTextSelected
                    ]}>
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
                      placeholderTextColor="#999"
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
                  { key: 'auto-weight', label: '⚖️ Smart Assignment', desc: 'Based on workload balance' },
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
                    📋 Recommended Assignment:
                  </ThemedText>
                  {(() => {
                    const kids = profiles.filter(p => p.profile_type === 'kid');
                    if (kids.length === 0) return (
                      <ThemedText style={styles.smartAssignmentText}>No kids available</ThemedText>
                    );
                    
                    // Find kid with lowest workload
                    const optimalKid = kids.reduce((min, current) => {
                      const currentWorkload = memberWorkloads[current.id] || 0;
                      const minWorkload = memberWorkloads[min.id] || 0;
                      return currentWorkload < minWorkload ? current : min;
                    });
                    
                    const optimalWorkload = memberWorkloads[optimalKid.id] || 0;
                    
                    return (
                      <ThemedText style={styles.smartAssignmentText}>
                        {optimalKid.avatar_emoji} {optimalKid.display_name} 
                        <ThemedText style={styles.smartAssignmentWorkload}>
                          {' '}(current workload: {optimalWorkload})
                        </ThemedText>
                      </ThemedText>
                    );
                  })()}
                </View>
              )}
            </View>

            {/* Member Selection (for non-auto assignment) */}
            {assignmentType !== 'auto-weight' && (
              <View style={styles.inputContainer}>
                <ThemedText style={styles.inputLabel}>
                  {assignmentType === 'single' ? 'Select Member' : 'Select Members'}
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
            )}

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
          <ThemedText style={styles.sectionTitle}>Active Chores</ThemedText>
          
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

        {/* Today's Chore Instances */}
        <View style={styles.questsSection}>
          <ThemedText style={styles.sectionTitle}>Today's Assignments</ThemedText>
          <ThemedText style={styles.sectionSubtitle}>
            All household members' chores for today
          </ThemedText>
          
          {instancesLoading ? (
            <View style={styles.loadingContainer}>
              <ThemedText style={styles.loadingText}>Loading today's assignments...</ThemedText>
            </View>
          ) : todaysChoreInstances.length === 0 ? (
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>No chores assigned for today.</ThemedText>
            </View>
          ) : (
            todaysChoreInstances.map((instance: any) => (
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
                        📅 {instance.chores?.chore_type || 'daily'}
                      </ThemedText>
                      <ThemedText style={styles.chorePoints}>
                        ⭐ {instance.chores?.point_value || 0} points
                      </ThemedText>
                      {instance.points_awarded > 0 && (
                        <ThemedText style={styles.pointsAwarded}>
                          🏆 Earned: {instance.points_awarded} points
                        </ThemedText>
                      )}
                    </View>

                    {/* Debug info for development */}
                    <View style={styles.debugInfo}>
                      <ThemedText style={styles.debugText}>Instance ID: {instance.id}</ThemedText>
                      <ThemedText style={styles.debugText}>Due: {new Date(instance.due_date).toLocaleString()}</ThemedText>
                      {instance.week_identifier && (
                        <ThemedText style={styles.debugText}>Week: {instance.week_identifier}</ThemedText>
                      )}
                      {instance.generation_batch_id && (
                        <ThemedText style={styles.debugText}>Batch: {instance.generation_batch_id}</ThemedText>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Household Overview */}
        <View style={styles.overviewSection}>
          <ThemedText style={styles.sectionTitle}>Guild Overview</ThemedText>
          
          <View style={styles.overviewCard}>
            <View style={styles.overviewRow}>
              <ThemedText style={styles.overviewLabel}>Total Active Chores:</ThemedText>
              <ThemedText style={styles.overviewValue}>{householdChores.length}</ThemedText>
            </View>
            <View style={styles.overviewRow}>
              <ThemedText style={styles.overviewLabel}>Guild Members:</ThemedText>
              <ThemedText style={styles.overviewValue}>{profiles.length}</ThemedText>
            </View>
            <View style={styles.overviewRow}>
              <ThemedText style={styles.overviewLabel}>Completed Today:</ThemedText>
              <ThemedText style={styles.overviewValue}>{completedToday}</ThemedText>
            </View>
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
    textAlign: 'center',
  },
  createButton: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  createForm: {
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
  formTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafbfc',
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
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  memberButtonSelected: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  memberButtonText: {
    fontSize: 14,
    color: '#2c3e50',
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
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  frequencyButtonSelected: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  frequencyButtonText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  frequencyButtonTextSelected: {
    color: 'white',
  },
  submitButton: {
    backgroundColor: '#34C759',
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
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  choreCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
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
    color: '#2c3e50',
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
    color: '#7f8c8d',
    marginBottom: 8,
  },
  choreAssignee: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  choreXP: {
    backgroundColor: '#34C759',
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
    color: '#7f8c8d',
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
    color: '#7f8c8d',
    marginBottom: 2,
  },
  choreLastDone: {
    fontSize: 12,
    color: '#7f8c8d',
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
    marginBottom: 100,
  },
  overviewCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f4',
  },
  overviewLabel: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  overviewValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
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
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  difficultyButtonSelected: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  difficultyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 2,
  },
  difficultyTextSelected: {
    color: 'white',
  },
  difficultySubtext: {
    fontSize: 12,
    color: '#7f8c8d',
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
    color: '#2c3e50',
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
    color: '#2c3e50',
    fontWeight: '500',
  },
  weekdayTextSelected: {
    color: 'white',
  },
  inputHint: {
    fontSize: 12,
    color: '#7f8c8d',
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
    color: '#2c3e50',
    marginBottom: 4,
  },
  assignmentTypeLabelSelected: {
    color: 'white',
  },
  assignmentTypeDesc: {
    fontSize: 12,
    color: '#7f8c8d',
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
    color: '#2c3e50',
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
    color: '#7f8c8d',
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
    color: '#2c3e50',
    marginBottom: 4,
  },
  smartAssignmentText: {
    fontSize: 14,
    color: '#34C759',
    fontWeight: '500',
  },
  smartAssignmentWorkload: {
    fontSize: 12,
    color: '#7f8c8d',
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
    color: '#2c3e50',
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
    color: '#2c3e50',
    marginBottom: 2,
  },
  timingTextSelected: {
    color: 'white',
  },
  timingDesc: {
    fontSize: 14,
    color: '#7f8c8d',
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
    color: '#2c3e50',
  },
  dayTypeTextSelected: {
    color: 'white',
  },
  sectionSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 12,
  },
  choreInstanceCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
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
    color: '#2c3e50',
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
  chorePoints: {
    fontSize: 12,
    color: '#007AFF',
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
});
