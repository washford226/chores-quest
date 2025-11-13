import { AnimatedXPBar } from '@/components/QuestCompletionAnimations';
import { ThemedText } from '@/components/ThemedTextNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

interface CompletionData {
  xpGained: number;
  oldXP: number;
  newXP: number;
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
  
  // Debug logging
  console.log('🎭 QuestCompletionNotification render - visible:', visible, 'completionData:', completionData);
  
  // Theme colors
  const primaryColor = useThemeColor('primary');
  const textColor = useThemeColor('text');
  const textMuted = useThemeColor('textMuted');
  const warningColor = useThemeColor('warning');
  const successColor = useThemeColor('success');

  useEffect(() => {
    console.log('🎭 QuestCompletionNotification useEffect - visible:', visible, 'completionData:', !!completionData);
    
    if (visible && completionData) {
      console.log('🎬 Starting quest completion animation sequence...');
      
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
      ]).start((finished) => {
        console.log('🎬 Quest completion animation finished:', finished);
        onAnimationComplete?.();
      });
    } else {
      console.log('🚫 Animation not starting - visible:', visible, 'completionData exists:', !!completionData);
    }
  }, [visible, completionData, fadeAnim, onAnimationComplete]);

  console.log('🎭 QuestCompletionNotification - About to render. visible:', visible, 'completionData exists:', !!completionData);

  if (!visible || !completionData) {
    console.log('🚫 QuestCompletionNotification - Not rendering due to visible/completionData check');
    return null;
  }

  console.log('✅ QuestCompletionNotification - Rendering notification with data:', completionData);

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
              oldXP={completionData.oldXP}
              newXP={completionData.newXP}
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
    bottom: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center' as const,
  } as const,
  content: {
    padding: 24,
    alignItems: 'center' as const,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    marginHorizontal: 20,
    maxWidth: 350,
    alignSelf: 'center' as const,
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