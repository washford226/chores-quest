import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { supabase } from '../../lib/supabase';
import { useCurrentHousehold, useCurrentProfile } from '../../store/appState';

export default function GuildMasterScreen() {
  const currentProfile = useCurrentProfile();
  const currentHousehold = useCurrentHousehold();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newChoreName, setNewChoreName] = useState('');
  const [newChoreDesc, setNewChoreDesc] = useState('');
  const [selectedMember, setSelectedMember] = useState<string>('');
  const [choreFrequency, setChoreFrequency] = useState<'daily' | 'weekly'>('daily');

  useEffect(() => {
    loadHouseholdProfiles();
  }, [currentHousehold]);

  const loadHouseholdProfiles = async () => {
    if (!currentHousehold?.id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', currentHousehold.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setProfiles(data || []);
    } catch (error) {
      console.error('Error loading profiles:', error);
    }
  };

  // Mock chores data - these will come from your database later
  const mockChores = [
    {
      id: '1',
      name: 'Take out trash',
      description: 'Empty all waste baskets and take to curb',
      assigned_to: 'Tommy',
      frequency: 'weekly',
      xp_reward: 15,
      status: 'active',
      last_completed: '2025-08-25'
    },
    {
      id: '2',
      name: 'Load dishwasher',
      description: 'Load dirty dishes and start cycle',
      assigned_to: 'Sarah',
      frequency: 'daily',
      xp_reward: 10,
      status: 'active',
      last_completed: '2025-08-28'
    },
    {
      id: '3',
      name: 'Make bed',
      description: 'Straighten sheets and arrange pillows',
      assigned_to: 'All Kids',
      frequency: 'daily',
      xp_reward: 5,
      status: 'active',
      last_completed: '2025-08-28'
    }
  ];

  const handleCreateChore = () => {
    if (!newChoreName.trim()) {
      Alert.alert('Error', 'Please enter a chore name');
      return;
    }
    
    // TODO: Implement actual chore creation
    Alert.alert('Success!', 'New quest created! (This will be implemented with your database)');
    setNewChoreName('');
    setNewChoreDesc('');
    setSelectedMember('');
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
            
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Quest Name</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="e.g., Clean your room"
                value={newChoreName}
                onChangeText={setNewChoreName}
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Description (Optional)</ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Additional details about this quest..."
                value={newChoreDesc}
                onChangeText={setNewChoreDesc}
                multiline
                numberOfLines={3}
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Assign To</ThemedText>
              <View style={styles.memberSelector}>
                {profiles.filter((m: any) => m.profile_type === 'kid').map((member: any) => (
                  <TouchableOpacity
                    key={member.id}
                    style={[
                      styles.memberButton,
                      selectedMember === member.id && styles.memberButtonSelected
                    ]}
                    onPress={() => setSelectedMember(member.id)}
                  >
                    <ThemedText style={[
                      styles.memberButtonText,
                      selectedMember === member.id && styles.memberButtonTextSelected
                    ]}>
                      {member.display_name}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Frequency</ThemedText>
              <View style={styles.frequencySelector}>
                <TouchableOpacity
                  style={[
                    styles.frequencyButton,
                    choreFrequency === 'daily' && styles.frequencyButtonSelected
                  ]}
                  onPress={() => setChoreFrequency('daily')}
                >
                  <ThemedText style={[
                    styles.frequencyButtonText,
                    choreFrequency === 'daily' && styles.frequencyButtonTextSelected
                  ]}>
                    Daily
                  </ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.frequencyButton,
                    choreFrequency === 'weekly' && styles.frequencyButtonSelected
                  ]}
                  onPress={() => setChoreFrequency('weekly')}
                >
                  <ThemedText style={[
                    styles.frequencyButtonText,
                    choreFrequency === 'weekly' && styles.frequencyButtonTextSelected
                  ]}>
                    Weekly
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleCreateChore}>
              <ThemedText style={styles.submitButtonText}>Create Quest</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Existing Quests */}
        <View style={styles.questsSection}>
          <ThemedText style={styles.sectionTitle}>Active Quests</ThemedText>
          
          {mockChores.map((chore) => (
            <View key={chore.id} style={styles.choreCard}>
              <View style={styles.choreHeader}>
                <View style={styles.choreInfo}>
                  <ThemedText style={styles.choreName}>{chore.name}</ThemedText>
                  <ThemedText style={styles.choreAssignee}>
                    Assigned to: {chore.assigned_to}
                  </ThemedText>
                </View>
                <View style={styles.choreXP}>
                  <ThemedText style={styles.xpText}>{chore.xp_reward} XP</ThemedText>
                </View>
              </View>
              
              {chore.description && (
                <ThemedText style={styles.choreDesc}>{chore.description}</ThemedText>
              )}
              
              <View style={styles.choreFooter}>
                <View style={styles.choreStats}>
                  <ThemedText style={styles.choreFreq}>
                    📅 {chore.frequency.charAt(0).toUpperCase() + chore.frequency.slice(1)}
                  </ThemedText>
                  <ThemedText style={styles.choreLastDone}>
                    Last: {new Date(chore.last_completed).toLocaleDateString()}
                  </ThemedText>
                </View>
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={() => handleDeleteChore(chore.id, chore.name)}
                >
                  <ThemedText style={styles.deleteButtonText}>🗑️</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* Household Overview */}
        <View style={styles.overviewSection}>
          <ThemedText style={styles.sectionTitle}>Guild Overview</ThemedText>
          
          <View style={styles.overviewCard}>
            <View style={styles.overviewRow}>
              <ThemedText style={styles.overviewLabel}>Total Active Quests:</ThemedText>
              <ThemedText style={styles.overviewValue}>{mockChores.length}</ThemedText>
            </View>
            <View style={styles.overviewRow}>
              <ThemedText style={styles.overviewLabel}>Guild Members:</ThemedText>
              <ThemedText style={styles.overviewValue}>{profiles.length}</ThemedText>
            </View>
            <View style={styles.overviewRow}>
              <ThemedText style={styles.overviewLabel}>Completed Today:</ThemedText>
              <ThemedText style={styles.overviewValue}>7</ThemedText>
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
});
