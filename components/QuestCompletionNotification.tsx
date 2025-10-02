import { AnimatedXPBar } from '@/components/QuestCompletionAnimations';
import { ThemedText } from '@/components/ThemedTextNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

interface CompletionData {
  xpGained: number;
  oldLevel: number;
  newLevel: number;
  leveledUp: boolean;
  availableRewards: any[];
  choreName: string;
}

interface QuestCompletionNotificationProps {
  visible: boolean;
  completionData: CompletionData | null;
  onAnimationComplete?: () => void;
}

export const QuestCompletionNotification: React.FC<QuestCompletionNotificationProps> = ({
  visible,
  completionData,
  onAnimationComplete,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // Theme colors
  const primaryColor = useThemeColor('primary');
  const textColor = useThemeColor('text');
  const textMuted = useThemeColor('textMuted');
  const warningColor = useThemeColor('warning');
  const successColor = useThemeColor('success');

  useEffect(() => {
    if (visible && completionData) {
      // Start animation sequence
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.delay(3000),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onAnimationComplete?.();
      });
    }
  }, [visible, completionData, fadeAnim, onAnimationComplete]);

  if (!visible || !completionData) return null;

  return (
    <Animated.View style={[
      styles.container,
      { opacity: fadeAnim }
    ]}>
      <View style={styles.content}>
        {/* Quest Complete Header */}
        <View style={styles.header}>
          <ThemedText style={[styles.title, { color: primaryColor }]}>
            🎉 Quest Complete!
          </ThemedText>
          <ThemedText style={[styles.questName, { color: textColor }]}>
            {completionData.choreName}
          </ThemedText>
        </View>

        {/* XP Section */}
        <View style={styles.xpSection}>
          {/* Animated XP Bar */}
          <View style={styles.xpBarContainer}>
            <AnimatedXPBar
              oldXP={0}
              newXP={completionData.xpGained}
            />
          </View>
        </View>

        {/* Level Up Indicator */}
        {completionData.leveledUp && (
          <View style={[styles.levelUpBanner, { backgroundColor: successColor }]}>
            <ThemedText style={styles.levelUpText}>
              ⬆️ Level {completionData.newLevel}!
            </ThemedText>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = {
  container: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  } as const,
  content: {
    padding: 16,
    paddingTop: 50, // Account for status bar
    alignItems: 'center' as const,
  } as const,
  header: {
    alignItems: 'center' as const,
    marginBottom: 12,
  } as const,
  title: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    textAlign: 'center' as const,
    marginBottom: 4,
  } as const,
  questName: {
    fontSize: 14,
    textAlign: 'center' as const,
    opacity: 0.8,
  } as const,
  xpSection: {
    alignItems: 'center' as const,
    marginBottom: 12,
    width: '100%' as const,
    maxWidth: 300,
  } as const,
  xpBarContainer: {
    width: '100%' as const,
  } as const,
  levelUpBanner: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center' as const,
    marginBottom: 12,
  } as const,
  levelUpText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold' as const,
  } as const,
};