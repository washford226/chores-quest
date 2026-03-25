import { useThemeColor } from '@/contexts/ThemeContext';
import type { AchievementUnlock } from '@/lib/achievements/types';
import React, { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';

interface AchievementUnlockBannerProps {
  unlocks: AchievementUnlock[];
  visible: boolean;
  onAnimationComplete?: () => void;
}

export const AchievementUnlockBanner: React.FC<AchievementUnlockBannerProps> = ({
  unlocks,
  visible,
  onAnimationComplete,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const glowLoopRef = useRef<any>(null); // Store reference to the glow loop animation
  
  const successColor = useThemeColor('success');
  const textColor = useThemeColor('text');
  
  const achievement = unlocks[0]?.achievement; // Show the first achievement

  useEffect(() => {
    if (visible && achievement) {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(-100);
      glowAnim.setValue(0);

      // Start glow animation loop separately
      glowLoopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      glowLoopRef.current.start();

      // Start entrance animation (without glow loop in parallel)
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Auto-hide after 3 seconds
        setTimeout(() => {
          if (onAnimationComplete) {
            onAnimationComplete();
          }
        }, 3000);
      });
    } else if (!visible) {
      // Stop glow animation loop
      if (glowLoopRef.current) {
        glowLoopRef.current.stop();
        glowLoopRef.current = null;
      }
      // Animate out when visibility is set to false
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, achievement, onAnimationComplete, fadeAnim, slideAnim, glowAnim]);

  // Create interpolations for enhanced glow effect
  const glowShadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.9],
  });

  const glowShadowRadius = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, 16],
  });

  const glowScale = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  if (!visible || !achievement) return null;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
    >
      <View style={{
        backgroundColor: 'transparent',
        padding: 16,
        paddingTop: 50, // Account for status bar
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
      }}>
        <View style={{
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}>
          {/* Achievement Icon - Circular with Enhanced Glow */}
          <Animated.View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: 'white',
              borderWidth: 3,
              borderColor: achievement.color,
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: achievement.color,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: glowShadowOpacity,
              shadowRadius: glowShadowRadius,
              elevation: 8,
              transform: [{ scale: glowScale }],
            }}
          >
            {/* Additional outer glow layer */}
            <Animated.View style={{
              position: 'absolute',
              top: -6,
              left: -6,
              right: -6,
              bottom: -6,
              borderRadius: 46,
              backgroundColor: 'transparent',
              borderWidth: 1,
              borderColor: achievement.color,
              shadowColor: achievement.color,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: glowShadowOpacity,
              shadowRadius: 20,
              opacity: 0.6,
            }} />

            <Text style={{ fontSize: 48 }}>
              {achievement.icon}
            </Text>
          </Animated.View>

          {/* Content */}
          <View style={{
            alignItems: 'center',
            gap: 4,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: 'white',
              textAlign: 'center',
              textShadowColor: 'rgba(0,0,0,0.75)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 2,
            }}>
              🏆 Achievement Unlocked!
            </Text>
            <Text style={{
              fontSize: 16,
              color: achievement.color,
              textAlign: 'center',
              fontWeight: '600',
              textShadowColor: 'rgba(0,0,0,0.75)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 2,
            }}>
              {achievement.title}
            </Text>
            {unlocks.length > 1 && (
              <Text style={{
                fontSize: 12,
                color: achievement.color,
                textAlign: 'center',
                opacity: 0.8,
                fontWeight: '500',
                textShadowColor: 'rgba(0,0,0,0.75)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 2,
              }}>
                +{unlocks.length - 1} more
              </Text>
            )}
          </View>
        </View>
      </View>
    </Animated.View>
  );
};