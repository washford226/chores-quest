import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { AchievementUnlock } from '@/lib/achievements/types';
import React, { useEffect, useRef } from 'react';
import {
    Animated,
    Dimensions,
    Modal,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

interface AchievementUnlockModalProps {
  unlocks: AchievementUnlock[];
  visible: boolean;
  onClose: () => void;
  onMarkNotified?: (achievementId: string) => void;
}

export const AchievementUnlockModal: React.FC<AchievementUnlockModalProps> = ({
  unlocks,
  visible,
  onClose,
  onMarkNotified
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'tabIconDefault');
  
  const { width: screenWidth } = Dimensions.get('window');
  
  useEffect(() => {
    if (visible && unlocks.length > 0) {
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 100,
          useNativeDriver: true
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true
        })
      ]).start();
    } else {
      // Reset animations
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.3);
      slideAnim.setValue(50);
    }
  }, [visible, unlocks.length]);
  
  const handleClose = () => {
    // Mark all as notified
    unlocks.forEach(unlock => {
      onMarkNotified?.(unlock.achievement.id);
    });
    
    // Animate out
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.3,
        duration: 200,
        useNativeDriver: true
      })
    ]).start(() => {
      onClose();
    });
  };
  
  if (!visible || unlocks.length === 0) {
    return null;
  }
  
  const renderAchievement = (unlock: AchievementUnlock, index: number) => {
    const achievement = unlock.achievement;
    
    return (
      <Animated.View
        key={achievement.id}
        style={{
          opacity: fadeAnim,
          transform: [
            { scale: scaleAnim },
            { translateY: slideAnim }
          ]
        }}
      >
        <ThemedView style={{
          backgroundColor: backgroundColor,
          borderRadius: 16,
          padding: 20,
          marginBottom: index < unlocks.length - 1 ? 16 : 0,
          borderWidth: 2,
          borderColor: achievement.color,
          shadowColor: achievement.color,
          shadowOpacity: 0.3,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 5 }
        }}>
          {/* Achievement Icon and Rarity */}
          <View style={{
            alignItems: 'center',
            marginBottom: 16
          }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: achievement.color + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 8
            }}>
              <Text style={{
                fontSize: 40,
                lineHeight: 48
              }}>
                {achievement.icon}
              </Text>
            </View>
            
            {/* Rarity Badge */}
            <View style={{
              backgroundColor: achievement.color,
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 12
            }}>
              <ThemedText style={{
                fontSize: 12,
                fontWeight: '700',
                color: 'white',
                textTransform: 'uppercase'
              }}>
                {achievement.rarity}
              </ThemedText>
            </View>
          </View>
          
          {/* Achievement Details */}
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <ThemedText style={{
              fontSize: 24,
              fontWeight: '700',
              color: textColor,
              textAlign: 'center',
              marginBottom: 8
            }}>
              {achievement.title}
            </ThemedText>
            
            <ThemedText style={{
              fontSize: 16,
              color: mutedColor,
              textAlign: 'center',
              lineHeight: 22,
              marginBottom: 12
            }}>
              {achievement.description}
            </ThemedText>
            
            {/* Points Badge */}
            <View style={{
              backgroundColor: achievement.color + '20',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: achievement.color
            }}>
              <ThemedText style={{
                fontSize: 16,
                fontWeight: '600',
                color: achievement.color
              }}>
                +{achievement.points} points
              </ThemedText>
            </View>
          </View>
          
          {/* Progress Info (if available) */}
          {unlock.progress && (
            <View style={{
              backgroundColor: mutedColor + '10',
              borderRadius: 8,
              padding: 12,
              marginBottom: 16
            }}>
              <ThemedText style={{
                fontSize: 12,
                color: mutedColor,
                textAlign: 'center'
              }}>
                Progress: {unlock.progress.current_progress}/{unlock.progress.target_progress}
              </ThemedText>
            </View>
          )}
        </ThemedView>
      </Animated.View>
    );
  };
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={{
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20
      }}>
        {/* Celebration Header */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
            marginBottom: 20
          }}
        >
          <View style={{ alignItems: 'center' }}>
            <Text style={{
              fontSize: 48,
              marginBottom: 8
            }}>
              🎉
            </Text>
            <ThemedText style={{
              fontSize: 28,
              fontWeight: '700',
              color: 'white',
              textAlign: 'center'
            }}>
              Achievement{unlocks.length > 1 ? 's' : ''} Unlocked!
            </ThemedText>
            {unlocks.length > 1 && (
              <ThemedText style={{
                fontSize: 16,
                color: 'white',
                opacity: 0.8,
                marginTop: 4
              }}>
                {unlocks.length} new achievements
              </ThemedText>
            )}
          </View>
        </Animated.View>
        
        {/* Achievement Cards */}
        <View style={{
          maxHeight: '70%',
          width: Math.min(screenWidth - 40, 400)
        }}>
          {unlocks.map(renderAchievement)}
        </View>
        
        {/* Close Button */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            marginTop: 20
          }}
        >
          <TouchableOpacity
            onPress={handleClose}
            style={{
              backgroundColor: 'white',
              paddingHorizontal: 32,
              paddingVertical: 16,
              borderRadius: 25,
              shadowColor: 'white',
              shadowOpacity: 0.3,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 }
            }}
          >
            <ThemedText style={{
              fontSize: 16,
              fontWeight: '600',
              color: '#333'
            }}>
              Awesome!
            </ThemedText>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};