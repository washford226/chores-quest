import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { supabase } from '../../lib/supabase';

const AVATAR_OPTIONS = ['👦', '👧', '🧒', '🦸‍♂️', '🦸‍♀️', '🧙‍♂️', '🧙‍♀️', '🦄', '🐻', '🦊', '🐼', '🦁'];

interface RouteParams {
  householdId?: string;
  editProfileId?: string;
}

export default function AddEditKidProfileScreen() {
  const params = useLocalSearchParams();
  const isEditing = !!params.editProfileId;
  
  const [formData, setFormData] = useState({
    displayName: '',
    avatar: '',
    pin: '',
    pinConfirm: '',
  });
  const [loading, setLoading] = useState(false);

  const handleAvatarSelect = (avatar: string) => {
    setFormData(prev => ({ ...prev, avatar }));
  };

  const validateForm = () => {
    if (!formData.displayName.trim()) {
      Alert.alert('Error', 'Please enter a name for this profile');
      return false;
    }

    if (!formData.avatar) {
      Alert.alert('Error', 'Please select an avatar');
      return false;
    }

    // PIN is optional but if entered, must be valid
    if (formData.pin) {
      if (formData.pin.length !== 4 || !/^\d{4}$/.test(formData.pin)) {
        Alert.alert('Error', 'PIN must be exactly 4 digits');
        return false;
      }

      if (formData.pin !== formData.pinConfirm) {
        Alert.alert('Error', 'PINs do not match');
        return false;
      }
    }

    return true;
  };

  const handleSaveProfile = async () => {
    if (!validateForm() || loading) return;

    setLoading(true);

    try {
      if (isEditing) {
        // Update existing profile
        const { error } = await supabase
          .from('profiles')
          .update({
            display_name: formData.displayName.trim(),
            avatar_emoji: formData.avatar,
            pin_hash: formData.pin ? `simple:${formData.pin}` : null, // TODO: Proper hashing
            updated_at: new Date().toISOString(),
          })
          .eq('id', params.editProfileId);

        if (error) throw error;

        Alert.alert('Success!', 'Profile updated successfully', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        // Create new kid profile
        const { error } = await supabase
          .from('profiles')
          .insert({
            household_id: params.householdId,
            display_name: formData.displayName.trim(),
            avatar_emoji: formData.avatar,
            profile_type: 'kid',
            pin_hash: formData.pin ? `simple:${formData.pin}` : null, // TODO: Proper hashing
          });

        if (error) throw error;

        Alert.alert('Success!', `${formData.displayName}'s profile has been created!`, [
          { text: 'OK', onPress: () => router.back() }
        ]);
      }
    } catch (error: any) {
      Alert.alert('Error', `Failed to ${isEditing ? 'update' : 'create'} profile: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
          <ThemedView style={styles.form}>
            <ThemedText style={styles.title}>
              {isEditing ? 'Edit Profile' : 'Create Kid Profile'}
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              {isEditing ? 'Update profile information' : 'Add a new family member to your household'}
            </ThemedText>

            {/* Name Input */}
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Name</ThemedText>
              <TextInput
                style={styles.textInput}
                placeholder="Enter name (e.g., Alex, Emma)"
                placeholderTextColor="#999"
                value={formData.displayName}
                onChangeText={(text) => setFormData(prev => ({ ...prev, displayName: text }))}
                maxLength={30}
              />
            </View>

            {/* Avatar Selection */}
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Choose an Avatar</ThemedText>
              <View style={styles.avatarGrid}>
                {AVATAR_OPTIONS.map((avatar, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.avatarOption,
                      formData.avatar === avatar && styles.avatarSelected
                    ]}
                    onPress={() => handleAvatarSelect(avatar)}
                  >
                    <ThemedText style={styles.avatarEmoji}>{avatar}</ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Optional PIN */}
            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>PIN (Optional)</ThemedText>
              <ThemedText style={styles.inputHelper}>
                Set a 4-digit PIN if this child wants extra security
              </ThemedText>
              <View style={styles.pinContainer}>
                <TextInput
                  style={styles.pinInput}
                  placeholder="PIN"
                  placeholderTextColor="#999"
                  value={formData.pin}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, pin: text.replace(/[^0-9]/g, '').substring(0, 4) }))}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
                <TextInput
                  style={styles.pinInput}
                  placeholder="Confirm"
                  placeholderTextColor="#999"
                  value={formData.pinConfirm}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, pinConfirm: text.replace(/[^0-9]/g, '').substring(0, 4) }))}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => router.back()}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.saveButton, loading && styles.buttonDisabled]}
                onPress={handleSaveProfile}
                disabled={loading}
              >
                <ThemedText style={styles.saveButtonText}>
                  {loading ? 'Saving...' : isEditing ? 'Update Profile' : 'Create Profile'}
                </ThemedText>
              </TouchableOpacity>
            </View>

            {!isEditing && (
              <View style={styles.infoBox}>
                <ThemedText style={styles.infoText}>
                  💡 After creating this profile, {formData.displayName || 'they'} will be able to select it from the main profile screen to start their quests!
                </ThemedText>
              </View>
            )}
          </ThemedView>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 20,
    justifyContent: 'center',
  },
  form: {
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    opacity: 0.7,
    color: '#666',
  },
  inputContainer: {
    marginBottom: 25,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  inputHelper: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  avatarOption: {
    width: '23%',
    aspectRatio: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  avatarSelected: {
    borderColor: '#34C759',
    backgroundColor: '#e8f5e8',
  },
  avatarEmoji: {
    fontSize: 30,
  },
  pinContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pinInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    backgroundColor: '#fafafa',
    width: '48%',
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  cancelButton: {
    flex: 0.45,
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  cancelButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
  },
  saveButton: {
    flex: 0.45,
    backgroundColor: '#34C759',
    padding: 15,
    borderRadius: 10,
  },
  saveButtonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  infoBox: {
    backgroundColor: '#f0f8ff',
    borderLeftWidth: 4,
    borderLeftColor: '#34C759',
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
  },
  infoText: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20,
  },
});
