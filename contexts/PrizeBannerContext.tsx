import React, { createContext, ReactNode, useContext, useState } from 'react';

export interface PrizeGainData {
  prizeTitle: string;
  prizeDescription?: string;
  prizeCategory: 'privilege' | 'monetary' | 'activity' | 'item' | 'other';
  prizeIcon?: string;
  questName: string;
  pointsEarned: number;
  totalPoints: number;
  pointsRequired: number;
  progressPercentage: number; // 0-100
  isUnlocked: boolean;
  targetScope: 'individual' | 'group';
}

interface PrizeBannerContextType {
  showPrizeBanner: (prizeData: PrizeGainData) => void;
  hidePrizeBanner: () => void;
  isVisible: boolean;
}

const PrizeBannerContext = createContext<PrizeBannerContextType | undefined>(undefined);

interface PrizeBannerProviderProps {
  children: ReactNode;
}

export const PrizeBannerProvider: React.FC<PrizeBannerProviderProps> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentPrizeData, setCurrentPrizeData] = useState<PrizeGainData | null>(null);

  const showPrizeBanner = (prizeData: PrizeGainData) => {
    setCurrentPrizeData(prizeData);
    setIsVisible(true);

    // Auto-hide after 3.5 seconds (slightly longer than XP banner)
    setTimeout(() => {
      setIsVisible(false);
    }, 3500);
  };

  const hidePrizeBanner = () => {
    setIsVisible(false);
  };

  const value = {
    showPrizeBanner,
    hidePrizeBanner,
    isVisible,
  };

  return (
    <PrizeBannerContext.Provider value={value}>
      {children}
      <PrizeBanner
        visible={isVisible}
        prizeData={currentPrizeData}
        onAnimationComplete={() => setIsVisible(false)}
      />
    </PrizeBannerContext.Provider>
  );
};

export const usePrizeBanner = (): PrizeBannerContextType => {
  const context = useContext(PrizeBannerContext);
  if (!context) {
    throw new Error('usePrizeBanner must be used within a PrizeBannerProvider');
  }
  return context;
};

// Prize Banner Component
import { ThemedText } from '@/components/ThemedTextNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

interface PrizeBannerProps {
  visible: boolean;
  prizeData: PrizeGainData | null;
  onAnimationComplete?: () => void;
}

const AnimatedPointsCounter: React.FC<{ from: number; to: number; duration: number; style: any }> = ({
  from,
  to,
  duration,
  style,
}) => {
  const [displayValue, setDisplayValue] = useState(from);
  const animatedValue = useRef(new Animated.Value(from)).current;

  useEffect(() => {
    animatedValue.setValue(from);
    
    const listener = animatedValue.addListener(({ value }) => {
      setDisplayValue(Math.floor(value));
    });

    Animated.timing(animatedValue, {
      toValue: to,
      duration,
      useNativeDriver: false,
    }).start();

    return () => {
      animatedValue.removeListener(listener);
    };
  }, [from, to, duration, animatedValue]);

  return (
    <Animated.Text style={style}>
      {displayValue}
    </Animated.Text>
  );
};

const PrizeBanner: React.FC<PrizeBannerProps> = ({
  visible,
  prizeData,
  onAnimationComplete,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const [showPointsCounter, setShowPointsCounter] = useState(false);
  
  const primaryColor = useThemeColor('primary');
  const successColor = useThemeColor('success');
  const warningColor = useThemeColor('warning');
  const textColor = useThemeColor('text');
  const backgroundCard = useThemeColor('backgroundCard');
  const borderColor = useThemeColor('border');
  const infoColor = useThemeColor('info');
  
  useEffect(() => {
    if (visible && prizeData) {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(-100);
      progressAnim.setValue(0);
      pulseAnim.setValue(0);
      
      // Start banner slide down and fade in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: false,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: false,
        }),
      ]).start(() => {
        // Show points counter animation and progress bar
        setShowPointsCounter(true);
        
        // Animate progress bar
        Animated.timing(progressAnim, {
          toValue: prizeData.progressPercentage / 100,
          duration: 2000,
          useNativeDriver: false,
        }).start();
        
        // Add pulsing animation for unlocked prizes
        if (prizeData.isUnlocked) {
          Animated.loop(
            Animated.sequence([
              Animated.timing(pulseAnim, {
                toValue: 1,
                duration: 600,
                useNativeDriver: false,
              }),
              Animated.timing(pulseAnim, {
                toValue: 0,
                duration: 600,
                useNativeDriver: false,
              }),
            ]),
            { iterations: 3 }
          ).start();
        }
        
        // Hold for a moment, then slide up
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 600,
              useNativeDriver: false,
            }),
            Animated.timing(slideAnim, {
              toValue: -100,
              duration: 600,
              useNativeDriver: false,
            }),
          ]).start(() => {
            setShowPointsCounter(false);
            onAnimationComplete?.();
          });
        }, 3500);
      });
    }
  }, [visible, prizeData, fadeAnim, slideAnim, progressAnim, pulseAnim, onAnimationComplete]);

  if (!visible || !prizeData) {
    return null;
  }

  // Get category color
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'privilege':
        return warningColor; // Gold for privileges
      case 'monetary':
        return successColor; // Green for money
      case 'activity':
        return infoColor; // Blue for activities
      case 'item':
        return primaryColor; // Primary for items
      default:
        return textColor; // Default for other
    }
  };

  const categoryColor = getCategoryColor(prizeData.prizeCategory);

  // Calculate old points for animation (total - earned)
  const oldPoints = prizeData.totalPoints - prizeData.pointsEarned;

  // Create animated width value
  const animatedWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', `${prizeData.progressPercentage}%`],
  });

  // Pulse animation for unlocked prizes
  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.05, 1],
  });

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.8, 1, 0.8],
  });

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }
      ]}
    >
      <Animated.View 
        style={[
          styles.banner, 
          { 
            backgroundColor: backgroundCard + 'F0',
            borderColor: borderColor + '80',
            transform: prizeData.isUnlocked ? [{ scale: pulseScale }] : [],
            opacity: prizeData.isUnlocked ? pulseOpacity : 1,
          }
        ]}
      >
        <View style={styles.content}>
          {/* Quest name */}
          <ThemedText style={[styles.questName, { color: textColor }]}>
            {prizeData.questName}
          </ThemedText>
          
          {/* Points gain */}
          <View style={styles.pointsSection}>
            <ThemedText style={[styles.pointsGainText, { color: categoryColor }]}>
              +{prizeData.pointsEarned} Points
            </ThemedText>
            
            {/* Animated Points counter */}
            {showPointsCounter && (
              <AnimatedPointsCounter
                from={oldPoints}
                to={prizeData.totalPoints}
                duration={1500}
                style={[styles.pointsCounter, { 
                  backgroundColor: categoryColor + '30',
                  borderColor: categoryColor + '60',
                  color: textColor 
                }]}
              />
            )}
          </View>

          {/* Prize Information */}
          <View style={styles.prizeSection}>
            <View style={styles.prizeHeader}>
              <ThemedText style={[styles.prizeTitle, { color: categoryColor }]}>
                {prizeData.prizeIcon} {prizeData.prizeTitle}
              </ThemedText>
              <View style={[styles.categoryBadge, { backgroundColor: categoryColor + '20' }]}>
                <ThemedText style={[styles.categoryText, { color: categoryColor }]}>
                  {prizeData.prizeCategory.charAt(0).toUpperCase() + prizeData.prizeCategory.slice(1)}
                </ThemedText>
              </View>
            </View>
            
            {prizeData.prizeDescription && (
              <ThemedText style={[styles.prizeDescription, { color: textColor }]}>
                {prizeData.prizeDescription}
              </ThemedText>
            )}
            
            <View style={styles.progressHeader}>
              <ThemedText style={[styles.progressText, { color: textColor }]}>
                {prizeData.totalPoints} / {prizeData.pointsRequired} Points
              </ThemedText>
              <ThemedText style={[styles.percentageText, { color: categoryColor }]}>
                {Math.round(prizeData.progressPercentage)}%
              </ThemedText>
            </View>
            
            <View style={[styles.progressBarContainer, { 
              backgroundColor: borderColor + '40',
              borderColor: borderColor 
            }]}>
              <Animated.View 
                style={[
                  styles.progressBar,
                  { 
                    backgroundColor: prizeData.isUnlocked ? successColor : categoryColor,
                    width: animatedWidth,
                  }
                ]}
              />
            </View>
          </View>

          {/* Unlock indicator if applicable */}
          {prizeData.isUnlocked && (
            <ThemedText style={[styles.unlockedText, { color: successColor }]}>
              Prize Unlocked! Ready to redeem!
            </ThemedText>
          )}
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999, // Slightly lower than XP banner to avoid conflicts
  },
  banner: {
    marginHorizontal: 16,
    marginTop: 60,
    borderRadius: 20,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 15,
    overflow: 'hidden',
  },
  content: {
    padding: 24,
    alignItems: 'center',
    position: 'relative',
  },
  questName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  pointsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 20,
  },
  pointsGainText: {
    fontSize: 24,
    fontWeight: '900',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  pointsCounter: {
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 80,
    textAlign: 'center',
    borderWidth: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  prizeSection: {
    width: '100%',
    marginBottom: 8,
  },
  prizeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  prizeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    flex: 1,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  prizeDescription: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  percentageText: {
    fontSize: 16,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  progressBarContainer: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  progressBar: {
    height: '100%',
    borderRadius: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 3,
  },
  unlockedText: {
    fontSize: 16,
    fontWeight: '900',
    marginTop: 16,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
});