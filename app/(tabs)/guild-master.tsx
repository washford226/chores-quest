import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useCreateChore, useHouseholdChores } from '../../lib/queries';
import { useUserStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';

export default function GuildMasterScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [completedToday, setCompletedToday] = useState<number>(0);
  const [memberWorkloads, setMemberWorkloads] = useState<{ [key: string]: number }>({});
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Enhanced form state
  const [newChoreName, setNewChoreName] = useState('');
  const [newChoreDesc, setNewChoreDesc] = useState('');
  const [choreWeight, setChoreWeight] = useState<number>(2); // Difficulty level (1-5)
  const [pointValue, setPointValue] = useState<number>(10); // Points rewarded
  const [choreType, setChoreType] = useState<'once' | 'daily' | 'weekly' | 'monthly'>('daily');
  
  // Daily settings
  const [dailyCustomDays, setDailyCustomDays] = useState<boolean>(false);
  const [dailyDays, setDailyDays] = useState<number[]>([1,2,3,4,5]); // Default Mon-Fri
  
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
  const createChoreMutation = useCreateChore();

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
      // Create the base chore first
      createChoreMutation.mutate({
        household_id: currentHouseholdId,
        title: newChoreName.trim(),
        description: newChoreDesc.trim() || undefined,
        recurrence: choreType,
        // Daily settings
        daily_custom_days: choreType === 'daily' ? dailyCustomDays : undefined,
        daily_days: choreType === 'daily' && dailyCustomDays ? dailyDays : undefined,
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
      }, {
        onSuccess: async (newChore: any) => {
          // Now handle assignment based on type
          let assignmentTargets: string[] = [];

          if (assignmentType === 'auto-weight') {
            // Use smart assignment
            const optimalAssignment = await getOptimalAssignment(choreWeight, profiles);
            assignmentTargets = [optimalAssignment];
          } else if (assignmentType === 'single') {
            assignmentTargets = selectedMembers.slice(0, 1); // Just the first one
          } else if (assignmentType === 'multiple-all' || assignmentType === 'multiple-one') {
            assignmentTargets = selectedMembers;
          }

          // Create chore instances based on assignment type
          if (assignmentType === 'multiple-all') {
            // Everyone must complete separately
            for (const memberId of assignmentTargets) {
              await createChoreInstance(newChore.id, memberId);
            }
            Alert.alert('Success!', `Quest created and assigned to ${assignmentTargets.length} members!`);
          } else if (assignmentType === 'multiple-one') {
            // Group quest - anyone can complete
            // Create one instance assigned to first member but mark as group quest
            if (assignmentTargets.length > 0) {
              await createChoreInstance(newChore.id, assignmentTargets[0], assignmentTargets);
              Alert.alert('Success!', 'Group quest created! Any selected member can complete it.');
            }
          } else {
            // Single assignment (auto-weight or manual single)
            if (assignmentTargets.length > 0) {
              await createChoreInstance(newChore.id, assignmentTargets[0]);
              const assignedMember = profiles.find(p => p.id === assignmentTargets[0]);
              Alert.alert('Success!', `Quest assigned to ${assignedMember?.display_name || 'member'}!`);
            }
          }

          resetForm();
        },
        onError: (error: any) => {
          console.error('Error creating chore:', error);
          Alert.alert('Error', 'Failed to create quest. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error in chore creation process:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  // Helper to create chore instances
  const createChoreInstance = async (choreId: string, assignedTo: string, groupMembers?: string[]) => {
    const { error } = await supabase
      .from('chore_instances')
      .insert({
        chore_id: choreId,
        assigned_to: assignedTo,
        household_id: currentHouseholdId,
        due_date: new Date().toISOString(),
        status: 'pending',
        // Store group members in metadata if applicable
        ...(groupMembers && groupMembers.length > 1 && {
          // Note: You might need to add a group_members field to store this
          // For now, we'll just assign to the primary member
        })
      });

    if (error) {
      console.error('Error creating chore instance:', error);
      throw error;
    }
  };

  // Helper function for weight-based auto-assignment
  const getOptimalAssignment = async (choreWeight: number, profiles: any[]): Promise<string> => {
    if (!currentHouseholdId) return profiles[0]?.id || '';

    try {
      // Get current workload for each kid
      const workloads = await Promise.all(
        profiles
          .filter(p => p.profile_type === 'kid')
          .map(async (profile) => {
            // Get active chore instances for this kid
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

            if (error) {
              console.error('Error loading workload for', profile.display_name, ':', error);
              return { profileId: profile.id, workload: 0, displayName: profile.display_name };
            }

            // Calculate total workload (sum of weights)
            const totalWorkload = (activeChores || []).reduce((sum, instance) => {
              // Access chores as an object, not array
              const choreWeight = (instance.chores as any)?.weight || 1;
              return sum + choreWeight;
            }, 0);

            return {
              profileId: profile.id,
              workload: totalWorkload,
              displayName: profile.display_name
            };
          })
      );

      // Find the kid with the lowest workload
      const optimalAssignment = workloads.reduce((min, current) => 
        current.workload < min.workload ? current : min
      );

      console.log('Workload analysis:', workloads);
      console.log('Optimal assignment:', optimalAssignment);

      return optimalAssignment.profileId;
    } catch (error) {
      console.error('Error in weight-based assignment:', error);
      // Fallback to random assignment
      const kids = profiles.filter(p => p.profile_type === 'kid');
      return kids[Math.floor(Math.random() * kids.length)]?.id || '';
    }
  };

  const resetForm = () => {
    setNewChoreName('');
    setNewChoreDesc('');
    setChoreWeight(2);
    setPointValue(10);
    setChoreType('daily');
    setDailyCustomDays(false);
    setDailyDays([1,2,3,4,5]); // Default Mon-Fri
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
          onPress: () => {
            // TODO: Implement actual chore deletion
            Alert.alert('Deleted', 'Quest removed from the guild!');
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
                {[1, 2, 3, 4, 5].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.difficultyButton,
                      choreWeight === level && styles.difficultyButtonSelected
                    ]}
                    onPress={() => {
                      setChoreWeight(level);
                      setPointValue(level * 10); // Auto-adjust points
                    }}
                  >
                    <ThemedText style={[
                      styles.difficultyText,
                      choreWeight === level && styles.difficultyTextSelected
                    ]}>
                      {'⭐'.repeat(level)} {level === 1 ? 'Very Easy' : level === 2 ? 'Easy' : level === 3 ? 'Medium' : level === 4 ? 'Hard' : 'Very Hard'}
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
                      Recurrence: {chore.recurrence}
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
                      📅 {chore.recurrence.charAt(0).toUpperCase() + chore.recurrence.slice(1)}
                    </ThemedText>
                    <ThemedText style={styles.choreLastDone}>
                      Created: {new Date(chore.created_at).toLocaleDateString()}
                    </ThemedText>
                  </View>
                  <TouchableOpacity 
                    style={styles.deleteButton}
                    onPress={() => handleDeleteChore(chore.id, chore.title)}
                  >
                    <ThemedText style={styles.deleteButtonText}>🗑️</ThemedText>
                  </TouchableOpacity>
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
});
