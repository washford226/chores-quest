import { AVATAR_OPTIONS, type AvatarOption } from '@/constants/Avatars';
import { useUnlockedAvatarIds } from '@/lib/queries/levelRewards';
import { useUserStore } from '@/lib/store';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Alert,
    Dimensions,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');
const cardWidth = (screenWidth - 80) / 3; // 3 cards per row with margins

interface AvatarPickerProps {
  selectedAvatar?: string;
  onAvatarSelect: (avatarId: string) => void;
  onClose?: () => void;
  showLockedAvatars?: boolean;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({ 
  selectedAvatar, 
  onAvatarSelect, 
  onClose,
  showLockedAvatars = true 
}) => {
  const { activeProfile } = useUserStore();
  const unlockedAvatarIds = useUnlockedAvatarIds(activeProfile?.id);
  const [showLocked, setShowLocked] = useState(showLockedAvatars);

  const getAvailableAvatars = (): AvatarOption[] => {
    if (!showLocked) {
      return AVATAR_OPTIONS.filter(avatar => unlockedAvatarIds.includes(avatar.id));
    }
    return AVATAR_OPTIONS;
  };

  const handleAvatarSelect = (avatar: AvatarOption) => {
    // Check if avatar is unlocked
    const isUnlocked = unlockedAvatarIds.includes(avatar.id);
    if (!isUnlocked) {
      Alert.alert(
        'Avatar Locked 🔒',
        'This avatar will be unlocked as you level up! Keep completing chores to unlock new themes and avatars.',
        [{ text: 'OK' }]
      );
      return;
    }

    onAvatarSelect(avatar.id);
  };

  const renderAvatarCard = (avatar: AvatarOption) => {
    const isSelected = selectedAvatar === avatar.id;
    const isUnlocked = unlockedAvatarIds.includes(avatar.id);
    
    const cardStyle = [
      styles.avatarCard,
      isSelected && styles.selectedCard,
      !isUnlocked && styles.lockedCard,
    ];

    return (
      <TouchableOpacity
        key={avatar.id}
        style={cardStyle}
        onPress={() => handleAvatarSelect(avatar)}
        className={`mb-4 rounded-2xl overflow-hidden shadow-lg ${
          isSelected ? 'border-4 border-green-400' : 'border border-gray-200'
        }`}
      >
        <View style={styles.cardContent} className="p-4 items-center">
          {/* Avatar Image */}
          <View style={styles.avatarImageContainer} className="mb-3 relative">
            <Image 
              source={avatar.image}
              style={[
                styles.avatarImage,
                !isUnlocked && styles.lockedImage
              ]}
              resizeMode="contain"
            />
            {!isUnlocked && (
              <View style={styles.lockOverlay} className="absolute inset-0 items-center justify-center bg-black bg-opacity-50 rounded-lg">
                <Ionicons name="lock-closed" size={24} color="#ffffff" />
              </View>
            )}
          </View>
          
          {/* Avatar Name */}
          <Text style={[
            styles.avatarName,
            !isUnlocked && styles.lockedText
          ]} className="text-base font-bold text-center">
            {avatar.name}
          </Text>
          
          {/* Status Badges */}
          {isSelected && (
            <View style={styles.selectedBadge} className="flex-row items-center bg-green-100 px-3 py-1 rounded-full mt-2">
              <Ionicons name="checkmark-circle" size={16} color="#28A745" />
              <Text style={styles.selectedText} className="text-green-700 text-xs font-medium ml-1">Selected</Text>
            </View>
          )}
          
          {!isUnlocked && (
            <View style={styles.lockedBadge} className="flex-row items-center bg-gray-800 bg-opacity-80 px-3 py-1 rounded-full mt-2">
              <Ionicons name="lock-closed" size={12} color="#ffffff" />
              <Text style={styles.lockedBadgeText} className="text-white text-xs font-medium ml-1">Locked</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const availableAvatars = getAvailableAvatars();
  const lockedCount = AVATAR_OPTIONS.length - unlockedAvatarIds.length;

  return (
    <View style={styles.container} className="flex-1 bg-white">
      {/* Header */}
      <View style={styles.header} className="flex-row justify-between items-center px-5 py-4 border-b border-gray-200">
        <Text style={styles.title} className="text-2xl font-bold text-gray-800">
          Choose Your Avatar
        </Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeButton} className="p-2 rounded-full bg-gray-100">
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Toggle (if there are locked avatars) */}
      {lockedCount > 0 && (
        <View style={styles.filterContainer} className="px-5 py-3 bg-gray-50">
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowLocked(!showLocked)}
            className="flex-row items-center"
          >
            <Ionicons 
              name={showLocked ? "eye" : "eye-off"} 
              size={20} 
              color="#666" 
              style={{ marginRight: 8 }}
            />
            <Text style={styles.filterText} className="text-gray-700 font-medium">
              {showLocked ? 'Hide Locked Avatars' : 'Show Locked Avatars'}
            </Text>
            <Text style={styles.filterCount} className="text-gray-500 text-sm ml-2">
              ({lockedCount} locked)
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Avatar Grid */}
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false} 
        className="flex-1 px-4"
      >
        <View style={styles.avatarGrid} className="flex-row flex-wrap justify-between pb-8 pt-4">
          {availableAvatars.map(renderAvatarCard)}
        </View>

        {/* Empty State */}
        {availableAvatars.length === 0 && (
          <View style={styles.emptyState} className="flex-1 items-center justify-center py-20">
            <Text className="text-4xl mb-4">🔒</Text>
            <Text style={styles.emptyTitle} className="text-xl font-bold text-gray-700 mb-2">
              No Avatars Available
            </Text>
            <Text style={styles.emptyText} className="text-gray-500 text-center leading-6">
              Keep completing chores to unlock new avatars!
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e5e9',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  closeButton: {
    padding: 8,
  },
  filterContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e5e9',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#495057',
  },
  filterCount: {
    fontSize: 14,
    color: '#6c757d',
  },
  scrollView: {
    flex: 1,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  avatarCard: {
    width: cardWidth,
    marginRight: 20,
    marginBottom: 20,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#e1e5e9',
  },
  selectedCard: {
    borderColor: '#28A745',
    borderWidth: 3,
  },
  lockedCard: {
    opacity: 0.7,
  },
  cardContent: {
    padding: 16,
    alignItems: 'center',
  },
  avatarImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  lockedImage: {
    opacity: 0.4,
  },
  lockOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
  },
  lockedText: {
    color: '#6c757d',
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 8,
  },
  selectedText: {
    color: '#28A745',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  lockedBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  lockedBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#495057',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 40,
  },
});

export default AvatarPicker;