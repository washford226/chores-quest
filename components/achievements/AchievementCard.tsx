import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { Achievement } from '@/lib/achievements/types';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface AchievementCardProps {
  achievement: Achievement;
  unlocked?: boolean;
  progress?: {
    current: number;
    target: number;
    percentage: number;
  };
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
}

export const AchievementCard: React.FC<AchievementCardProps> = ({
  achievement,
  unlocked = false,
  progress,
  onPress,
  size = 'medium'
}) => {
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'tabIconDefault');
  
  const getRarityStyle = (rarity: string) => {
    switch (rarity) {
      case 'legendary':
        return {
          borderColor: '#FFD700',
          borderWidth: 2,
          shadowColor: '#FFD700',
          shadowOpacity: 0.3,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 }
        };
      case 'epic':
        return {
          borderColor: '#9C27B0',
          borderWidth: 2,
          shadowColor: '#9C27B0',
          shadowOpacity: 0.2,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 }
        };
      case 'rare':
        return {
          borderColor: '#2196F3',
          borderWidth: 1.5,
          shadowColor: '#2196F3',
          shadowOpacity: 0.15,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 }
        };
      default:
        return {
          borderColor: mutedColor + '30',
          borderWidth: 1
        };
    }
  };
  
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: { padding: 8, minHeight: 60 },
          icon: { fontSize: 20 },
          title: { fontSize: 12 },
          description: { fontSize: 10 },
          points: { fontSize: 10 }
        };
      case 'large':
        return {
          container: { padding: 20, minHeight: 120 },
          icon: { fontSize: 40 },
          title: { fontSize: 20 },
          description: { fontSize: 16 },
          points: { fontSize: 14 }
        };
      default:
        return {
          container: { padding: 12, minHeight: 80 },
          icon: { fontSize: 28 },
          title: { fontSize: 16 },
          description: { fontSize: 12 },
          points: { fontSize: 12 }
        };
    }
  };
  
  const sizeStyles = getSizeStyles();
  const rarityStyle = getRarityStyle(achievement.rarity);
  const isLocked = !unlocked && achievement.hidden;
  
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      style={{ flex: size === 'small' ? 0 : 1 }}
    >
      <ThemedView
        style={[
          {
            backgroundColor,
            borderRadius: 12,
            ...sizeStyles.container,
            opacity: isLocked ? 0.6 : unlocked ? 1 : 0.8,
            ...rarityStyle
          }
        ]}
      >
        {/* Header with icon and rarity indicator */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8
        }}>
          <Text style={{
            ...sizeStyles.icon,
            color: isLocked ? mutedColor : achievement.color
          }}>
            {isLocked ? '🔒' : achievement.icon}
          </Text>
          
          <View style={{
            backgroundColor: achievement.color + '20',
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 8
          }}>
            <ThemedText style={{
              ...sizeStyles.points,
              color: achievement.color,
              fontWeight: '600'
            }}>
              {achievement.points}pts
            </ThemedText>
          </View>
        </View>
        
        {/* Title and description */}
        <ThemedText style={{
          ...sizeStyles.title,
          fontWeight: '700',
          color: isLocked ? mutedColor : textColor,
          marginBottom: 4
        }}>
          {isLocked ? 'Hidden Achievement' : achievement.title}
        </ThemedText>
        
        <ThemedText style={{
          ...sizeStyles.description,
          color: isLocked ? mutedColor : mutedColor,
          lineHeight: sizeStyles.description.fontSize * 1.3
        }}>
          {isLocked ? 'Complete more tasks to reveal' : achievement.description}
        </ThemedText>
        
        {/* Progress bar (if not unlocked and has progress) */}
        {!unlocked && progress && !isLocked && (
          <View style={{ marginTop: 8 }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 4
            }}>
              <ThemedText style={{
                fontSize: 10,
                color: mutedColor
              }}>
                Progress
              </ThemedText>
              <ThemedText style={{
                fontSize: 10,
                color: mutedColor
              }}>
                {progress.current}/{progress.target}
              </ThemedText>
            </View>
            
            <View style={{
              height: 4,
              backgroundColor: mutedColor + '30',
              borderRadius: 2,
              overflow: 'hidden'
            }}>
              <View style={{
                height: '100%',
                width: `${Math.min(progress.percentage, 100)}%`,
                backgroundColor: achievement.color,
                borderRadius: 2
              }} />
            </View>
          </View>
        )}
        
        {/* Unlocked indicator */}
        {unlocked && (
          <View style={{
            position: 'absolute',
            top: 8,
            right: 8,
            backgroundColor: '#4CAF50',
            borderRadius: 10,
            width: 20,
            height: 20,
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Text style={{ color: 'white', fontSize: 12 }}>✓</Text>
          </View>
        )}
        
        {/* Rarity badge */}
        {(achievement.rarity === 'epic' || achievement.rarity === 'legendary') && (
          <View style={{
            position: 'absolute',
            bottom: 8,
            right: 8,
            backgroundColor: achievement.color,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 6
          }}>
            <ThemedText style={{
              fontSize: 8,
              color: 'white',
              fontWeight: '700',
              textTransform: 'uppercase'
            }}>
              {achievement.rarity}
            </ThemedText>
          </View>
        )}
      </ThemedView>
    </TouchableOpacity>
  );
};