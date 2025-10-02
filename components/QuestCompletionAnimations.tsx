import { ThemedText } from '@/components/ThemedTextNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { calculateXPProgress } from '@/lib/store';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, View } from 'react-native';

interface AnimatedXPBarProps {
  oldXP: number;
  newXP: number;
  onAnimationComplete?: () => void;
}

export const AnimatedXPBar: React.FC<AnimatedXPBarProps> = ({ 
  oldXP, 
  newXP, 
  onAnimationComplete 
}) => {
  const primaryColor = useThemeColor('primary');
  const successColor = useThemeColor('success');
  const warningColor = useThemeColor('warning');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textMuted = useThemeColor('textMuted');

  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [currentDisplayXP, setCurrentDisplayXP] = useState(oldXP);
  
  const oldProgress = calculateXPProgress(oldXP);
  const newProgress = calculateXPProgress(newXP);
  const leveledUp = newProgress.level > oldProgress.level;

  useEffect(() => {
    // Animate progress bar fill
    const animateProgress = () => {
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 2000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start(() => {
        onAnimationComplete?.();
      });
    };

    // Animate counting numbers
    const animateCounter = () => {
      const steps = 30;
      const stepDuration = 2000 / steps;
      let currentStep = 0;

      const timer = setInterval(() => {
        currentStep++;
        const progress = currentStep / steps;
        const currentXP = oldXP + (newXP - oldXP) * progress;
        setCurrentDisplayXP(Math.floor(currentXP));

        if (currentStep >= steps) {
          clearInterval(timer);
          setCurrentDisplayXP(newXP);
        }
      }, stepDuration);

      return () => clearInterval(timer);
    };

    // Start animations
    animateProgress();
    const cleanup = animateCounter();

    // Pulse animation for level up
    if (leveledUp) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 600,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
        { iterations: 3 }
      ).start();
    }

    return cleanup;
  }, [oldXP, newXP, leveledUp, onAnimationComplete]);

  const currentProgress = calculateXPProgress(currentDisplayXP);
  const animatedWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      `${(oldProgress.progress * 100)}%`,
      `${(newProgress.progress * 100)}%`
    ],
  });

  return (
    <Animated.View 
      style={[
        {
          padding: 20,
          backgroundColor: backgroundCard,
          borderRadius: 16,
          marginVertical: 10,
        },
        leveledUp && { transform: [{ scale: pulseAnim }] }
      ]}
    >
      {/* Level Display */}
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
      }}>
        <ThemedText style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: primaryColor,
        }}>
          Level {currentProgress.level}
        </ThemedText>
        <ThemedText style={{
          fontSize: 14,
          color: textMuted,
        }}>
          {Math.floor(currentDisplayXP).toLocaleString()} XP
        </ThemedText>
      </View>

      {/* Progress Bar Container */}
      <View style={{
        height: 12,
        backgroundColor: backgroundCard,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: primaryColor + '30',
        overflow: 'hidden',
      }}>
        {/* Progress Bar Fill */}
        <Animated.View
          style={{
            height: '100%',
            width: animatedWidth,
            backgroundColor: leveledUp ? successColor : primaryColor,
            borderRadius: 4,
          }}
        />
      </View>

      {/* Progress Text */}
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
      }}>
        <ThemedText style={{
          fontSize: 12,
          color: textMuted,
        }}>
          {currentProgress.currentLevelXP.toLocaleString()} / {currentProgress.nextLevelXP.toLocaleString()}
        </ThemedText>
        <ThemedText style={{
          fontSize: 12,
          color: leveledUp ? successColor : warningColor,
          fontWeight: 'bold',
        }}>
          +{newXP - oldXP} XP
        </ThemedText>
      </View>

      {/* Level Up Indicator */}
      {leveledUp && (
        <View style={{
          position: 'absolute',
          top: -10,
          right: -10,
          backgroundColor: successColor,
          borderRadius: 20,
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderWidth: 2,
          borderColor: '#fff',
        }}>
          <ThemedText style={{
            fontSize: 12,
            fontWeight: 'bold',
            color: '#fff',
          }}>
            LEVEL UP!
          </ThemedText>
        </View>
      )}
    </Animated.View>
  );
};

interface AnimatedRewardCardProps {
  reward: any;
  index: number;
  onPress?: () => void;
}

export const AnimatedRewardCard: React.FC<AnimatedRewardCardProps> = ({
  reward,
  index,
  onPress,
}) => {
  const primaryColor = useThemeColor('primary');
  const backgroundCard = useThemeColor('backgroundCard');
  const successColor = useThemeColor('success');
  const textColor = useThemeColor('text');
  const textMuted = useThemeColor('textMuted');

  const slideAnim = useRef(new Animated.Value(50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Stagger animation based on index
    const delay = index * 200;

    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        delay,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        delay,
        easing: Easing.out(Easing.back(1.1)),
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  const getCategoryEmoji = (category: string) => {
    const emojis = {
      privilege: '👑',
      monetary: '💰',
      activity: '🎮',
      item: '🎁',
      other: '⭐'
    };
    return emojis[category as keyof typeof emojis] || '🎁';
  };

  return (
    <Animated.View
      style={{
        transform: [
          { translateY: slideAnim },
          { scale: scaleAnim }
        ],
        opacity: opacityAnim,
        backgroundColor: backgroundCard,
        borderRadius: 12,
        padding: 16,
        marginVertical: 6,
        borderWidth: 2,
        borderColor: primaryColor + '20',
        shadowColor: primaryColor,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
      }}
    >
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
          <ThemedText style={{
            fontSize: 24,
            marginRight: 12,
          }}>
            {getCategoryEmoji(reward.reward_category)}
          </ThemedText>
          <View style={{ flex: 1 }}>
            <ThemedText style={{
              fontSize: 16,
              fontWeight: 'bold',
              color: textColor,
              marginBottom: 4,
            }}>
              {reward.title}
            </ThemedText>
            <ThemedText style={{
              fontSize: 12,
              color: textMuted,
            }}>
              {reward.points_required?.toLocaleString()} points required
            </ThemedText>
          </View>
        </View>
        
        <View style={{
          backgroundColor: successColor,
          borderRadius: 20,
          paddingHorizontal: 8,
          paddingVertical: 4,
        }}>
          <ThemedText style={{
            fontSize: 10,
            fontWeight: 'bold',
            color: '#fff',
          }}>
            UNLOCKED
          </ThemedText>
        </View>
      </View>
    </Animated.View>
  );
};

interface FloatingParticleProps {
  index: number;
}

export const FloatingParticle: React.FC<FloatingParticleProps> = ({ index }) => {
  const successColor = useThemeColor('success');
  const warningColor = useThemeColor('warning');
  const primaryColor = useThemeColor('primary');
  
  const { width, height } = Dimensions.get('window');
  const translateX = useRef(new Animated.Value(Math.random() * width)).current;
  const translateY = useRef(new Animated.Value(height)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0)).current;
  const initialX = Math.random() * width;

  const colors = [successColor, warningColor, primaryColor];
  const particleColor = colors[index % colors.length];
  const particles = ['✨', '🎉', '⭐', '💫', '🌟'];
  const particle = particles[index % particles.length];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 3000 + Math.random() * 2000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: initialX + (Math.random() - 0.5) * 200,
        duration: 3000 + Math.random() * 2000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.back(2)),
          useNativeDriver: true,
        }),
        Animated.delay(2000),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        transform: [
          { translateX },
          { translateY },
          { scale }
        ],
        opacity,
      }}
    >
      <ThemedText style={{
        fontSize: 20,
        color: particleColor,
      }}>
        {particle}
      </ThemedText>
    </Animated.View>
  );
};