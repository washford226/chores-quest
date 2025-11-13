import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { AVATAR_OPTIONS, getDefaultAvatar } from '../../constants/Avatars';
import { initializeUserLevelRewards } from '../../lib/services/levelRewardService';
import { supabase } from '../../lib/supabase';

interface RouteParams {
  householdId?: string;
  editProfileId?: string;
}

export default function AddEditKidProfileScreen() {
  const params = useLocalSearchParams();
  const isEditing = !!params.editProfileId;
  
  const [formData, setFormData] = useState({
    displayName: '',
    avatar: getDefaultAvatar().id,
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
            avatar_id: formData.avatar,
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
        const { data: newProfile, error } = await supabase
          .from('profiles')
          .insert({
            household_id: params.householdId,
            display_name: formData.displayName.trim(),
            avatar_id: formData.avatar,
            profile_type: 'kid',
            pin_hash: formData.pin ? `simple:${formData.pin}` : null, // TODO: Proper hashing
          })
          .select()
          .single();

        if (error) throw error;

        // Initialize level rewards for new kid profile
        try {
          await initializeUserLevelRewards(newProfile.id);
        } catch (rewardError) {
          console.error('Failed to initialize level rewards for kid:', rewardError);
          // Don't fail the profile creation for this
        }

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
      className="flex-1 bg-gradient-to-br from-blue-50 to-indigo-100"
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} className="flex-1">
          <ThemedView style={styles.form} className="bg-white rounded-3xl shadow-2xl border border-gray-100">
            <ThemedText style={styles.title} className="text-3xl font-bold text-center mb-2 text-gray-800">
              {isEditing ? '✏️ Edit Profile' : '👨‍👩‍👧‍👦 Create Kid Profile'}
            </ThemedText>
            <ThemedText style={styles.subtitle} className="text-base text-center mb-8 text-gray-600 leading-6">
              {isEditing ? 'Update profile information' : 'Add a new family member to your household'}
            </ThemedText>

            {/* Name Input */}
            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                👤 Name
              </ThemedText>
              <TextInput
                style={styles.textInput}
                className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg focus:border-blue-400 focus:bg-white transition-colors"
                placeholder="Enter name (e.g., Alex, Emma)"
                placeholderTextColor="#9CA3AF"
                value={formData.displayName}
                onChangeText={(text) => setFormData(prev => ({ ...prev, displayName: text }))}
                maxLength={30}
              />
            </View>

            {/* Avatar Selection */}
            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-3">
                🎭 Choose an Avatar
              </ThemedText>
              <View style={styles.avatarGrid} className="flex-row flex-wrap justify-between">
                {AVATAR_OPTIONS.map((avatar) => (
                  <TouchableOpacity
                    key={avatar.id}
                    style={[
                      styles.avatarOption,
                      formData.avatar === avatar.id && styles.avatarSelected
                    ]}
                    className={`w-[23%] aspect-square rounded-2xl justify-center items-center mb-3 border-3 transition-all ${
                      formData.avatar === avatar.id 
                        ? 'border-blue-400 bg-blue-50 shadow-lg transform scale-105' 
                        : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
                    }`}
                    onPress={() => handleAvatarSelect(avatar.id)}
                  >
                    <Image 
                      source={avatar.image} 
                      style={styles.avatarImage}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Optional PIN */}
            <View style={styles.inputContainer} className="mb-6">
              <ThemedText style={styles.inputLabel} className="text-lg font-semibold text-gray-700 mb-2">
                🔒 PIN (Optional)
              </ThemedText>
              <ThemedText style={styles.inputHelper} className="text-sm text-gray-500 mb-4 leading-5">
                Set a 4-digit PIN if this child wants extra security for their profile
              </ThemedText>
              <View style={styles.pinContainer} className="flex-row justify-between">
                <TextInput
                  style={styles.pinInput}
                  className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg text-center font-mono focus:border-blue-400 focus:bg-white w-[48%]"
                  placeholder="PIN"
                  placeholderTextColor="#9CA3AF"
                  value={formData.pin}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, pin: text.replace(/[^0-9]/g, '').substring(0, 4) }))}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
                <TextInput
                  style={styles.pinInput}
                  className="border-2 border-gray-200 bg-gray-50 rounded-2xl px-4 py-4 text-lg text-center font-mono focus:border-blue-400 focus:bg-white w-[48%]"
                  placeholder="Confirm"
                  placeholderTextColor="#9CA3AF"
                  value={formData.pinConfirm}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, pinConfirm: text.replace(/[^0-9]/g, '').substring(0, 4) }))}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.buttonContainer} className="flex-row justify-between mt-4 mb-4">
              <TouchableOpacity
                style={styles.cancelButton}
                className="flex-1 mr-3 py-4 px-6 rounded-2xl border-2 border-gray-300 bg-gray-50 hover:bg-gray-100 transition-colors"
                onPress={() => router.back()}
              >
                <ThemedText style={styles.cancelButtonText} className="text-center text-lg font-semibold text-gray-600">
                  ❌ Cancel
                </ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.saveButton, loading && styles.buttonDisabled]}
                className={`flex-1 ml-3 py-4 px-6 rounded-2xl shadow-lg transition-all ${
                  loading 
                    ? 'bg-gray-400' 
                    : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 active:scale-95'
                }`}
                onPress={handleSaveProfile}
                disabled={loading}
              >
                <ThemedText style={styles.saveButtonText} className="text-center text-lg font-bold text-white">
                  {loading ? '⏳ Saving...' : isEditing ? '✅ Update Profile' : '🎉 Create Profile'}
                </ThemedText>
              </TouchableOpacity>
            </View>

            {!isEditing && (
              <View style={styles.infoBox} className="bg-gradient-to-r from-green-50 to-emerald-50 border-l-4 border-green-400 rounded-2xl p-6 mt-6 shadow-sm">
                <View className="flex-row items-start">
                  <ThemedText className="text-2xl mr-3">💡</ThemedText>
                  <View className="flex-1">
                    <ThemedText className="text-green-800 font-semibold text-base mb-2">
                      Great! You're almost done!
                    </ThemedText>
                    <ThemedText style={styles.infoText} className="text-green-700 text-sm leading-6">
                      After creating this profile, <ThemedText className="font-semibold">{formData.displayName || 'they'}</ThemedText> will be able to select it from the main profile screen to start their quests and earn rewards!
                    </ThemedText>
                  </View>
                </View>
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
  avatarImage: {
    width: '80%',
    height: '80%',
    borderRadius: 8,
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
