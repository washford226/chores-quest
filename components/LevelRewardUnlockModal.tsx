import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import {
    Animated,
    Dimensions,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import {
    getRarityColor,
    getRarityDisplay,
    getRarityEmoji,
    type LevelReward
} from '../constants/LevelRewards';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface LevelRewardUnlockModalProps {
  visible: boolean;
  level: number;
  rewards: LevelReward[];
  onClose: () => void;
}

export const LevelRewardUnlockModal: React.FC<LevelRewardUnlockModalProps> = ({
  visible,
  level,
  rewards,
  onClose,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const celebrationAnim = useRef(new Animated.Value(0)).current;
  
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'tabIconDefault');
  const primaryColor = useThemeColor({}, 'tint');

  useEffect(() => {
    if (visible && rewards.length > 0) {
      // Reset animations
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.3);
      slideAnim.setValue(50);
      celebrationAnim.setValue(0);

      // Animate in sequence
      Animated.sequence([
        // Main content animation
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 8,
            tension: 100,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
        // Celebration animation
        Animated.loop(
          Animated.sequence([
            Animated.timing(celebrationAnim, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(celebrationAnim, {
              toValue: 0,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
          { iterations: 3 }
        ),
      ]).start();
    } else {
      // Reset animations when hidden
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.3);
      slideAnim.setValue(50);
      celebrationAnim.setValue(0);
    }
  }, [visible, rewards.length]);

  const handleClose = () => {
    // Animate out
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.3,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const renderReward = (reward: LevelReward, index: number) => {
    const rarityColor = getRarityColor(reward.rarity);
    
    return (
      <Animated.View
        key={reward.id}
        style={{
          opacity: fadeAnim,
          transform: [
            { scale: scaleAnim },
            { translateY: slideAnim },
          ],
        }}
      >
        <ThemedView
          style={[
            styles.rewardCard,
            {
              borderColor: rarityColor,
              shadowColor: rarityColor,
            },
          ]}
        >
          {/* Reward Type Icon */}
          <View style={[styles.rewardTypeIcon, { backgroundColor: rarityColor + '20' }]}>
            <Ionicons
              name={reward.reward_type === 'theme' ? 'color-palette' : 'person'}
              size={32}
              color={rarityColor}
            />
          </View>

          {/* Rarity Badge */}
          <View style={[styles.rarityBadge, { backgroundColor: rarityColor }]}>
            <Text style={styles.rarityEmoji}>
              {getRarityEmoji(reward.rarity)}
            </Text>
            <Text style={styles.rarityText}>
              {getRarityDisplay(reward.rarity)}
            </Text>
          </View>

          {/* Reward Details */}
          <View style={styles.rewardDetails}>
            <Text style={[styles.rewardName, { color: textColor }]}>
              {reward.name}
            </Text>
            
            {reward.description && (
              <Text style={[styles.rewardDescription, { color: mutedColor }]}>
                {reward.description}
              </Text>
            )}

            <View style={styles.rewardType}>
              <Text style={[styles.rewardTypeText, { color: rarityColor }]}>
                {reward.reward_type === 'theme' ? '🎨 Theme' : '👤 Avatar'}
              </Text>
            </View>
          </View>

          {/* Unlock Badge */}
          <View style={styles.unlockBadge}>
            <Ionicons name="checkmark-circle" size={24} color="#28A745" />
            <Text style={styles.unlockText}>UNLOCKED!</Text>
          </View>
        </ThemedView>
      </Animated.View>
    );
  };

  if (!visible || rewards.length === 0) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        {/* Animated celebration emojis */}
        <Animated.View
          style={[
            styles.celebrationEmoji,
            { top: '20%', left: '10%' },
            {
              opacity: celebrationAnim,
              transform: [
                {
                  rotate: celebrationAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.emojiText}>🎉</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.celebrationEmoji,
            { top: '30%', right: '15%' },
            {
              opacity: celebrationAnim,
              transform: [
                {
                  rotate: celebrationAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['360deg', '0deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.emojiText}>🎁</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.celebrationEmoji,
            { bottom: '30%', left: '20%' },
            {
              opacity: celebrationAnim,
              transform: [
                {
                  rotate: celebrationAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '-360deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.emojiText}>✨</Text>
        </Animated.View>

        {/* Main content */}
        <View style={styles.modalContent}>
          {/* Header */}
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            }}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.levelBadge}>LEVEL {level}</Text>
              <Text style={styles.modalTitle}>
                🎊 NEW REWARDS UNLOCKED!
              </Text>
              <Text style={styles.modalSubtitle}>
                {rewards.length} new {rewards.length === 1 ? 'reward' : 'rewards'} to customize your adventure!
              </Text>
            </View>
          </Animated.View>

          {/* Rewards List */}
          <View style={styles.rewardsList}>
            {rewards.map(renderReward)}
          </View>

          {/* Close Button */}
          <Animated.View
            style={{
              opacity: fadeAnim,
            }}
          >
            <TouchableOpacity
              onPress={handleClose}
              style={[styles.closeButton, { backgroundColor: primaryColor }]}
            >
              <Text style={styles.closeButtonText}>Awesome!</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  celebrationEmoji: {
    position: 'absolute',
  },
  emojiText: {
    fontSize: 40,
  },
  modalContent: {
    width: Math.min(screenWidth - 40, 400),
    maxHeight: screenHeight * 0.8,
    backgroundColor: 'white',
    borderRadius: 24,
    overflow: 'hidden',
  },
  modalHeader: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f8f9fa',
  },
  levelBadge: {
    backgroundColor: '#FFD700',
    color: '#333',
    fontSize: 14,
    fontWeight: 'bold',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
    lineHeight: 22,
  },
  rewardsList: {
    maxHeight: screenHeight * 0.5,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  rewardCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    position: 'relative',
  },
  rewardTypeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  rarityBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rarityEmoji: {
    fontSize: 12,
    marginRight: 4,
  },
  rarityText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  rewardDetails: {
    alignItems: 'center',
    marginBottom: 16,
  },
  rewardName: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  rewardDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  rewardType: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  rewardTypeText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  unlockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d4edda',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  unlockText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#28A745',
    marginLeft: 8,
  },
  closeButton: {
    margin: 20,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 25,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
});

export default LevelRewardUnlockModal;