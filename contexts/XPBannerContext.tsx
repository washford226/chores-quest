import React, { createContext, ReactNode, useContext, useState } from 'react';

export interface XPGainData {
  amount: number;
  oldXP: number;
  newXP: number;
  questName: string;
  oldLevel?: number;
  newLevel?: number;
  leveledUp?: boolean;
}

interface XPBannerContextType {
  showXPBanner: (xpData: XPGainData) => void;
  hideXPBanner: () => void;
  isVisible: boolean;
}

const XPBannerContext = createContext<XPBannerContextType | undefined>(undefined);

interface XPBannerProviderProps {
  children: ReactNode;
}

export const XPBannerProvider: React.FC<XPBannerProviderProps> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentXPData, setCurrentXPData] = useState<XPGainData | null>(null);

  const showXPBanner = (xpData: XPGainData) => {
    setCurrentXPData(xpData);
    setIsVisible(true);

    // Auto-hide after 3 seconds
    setTimeout(() => {
      setIsVisible(false);
    }, 3000);
  };

  const hideXPBanner = () => {
    setIsVisible(false);
  };

  const value = {
    showXPBanner,
    hideXPBanner,
    isVisible,
  };

  return (
    <XPBannerContext.Provider value={value}>
      {children}
      <XPBanner
        visible={isVisible}
        xpData={currentXPData}
        onAnimationComplete={() => setIsVisible(false)}
      />
    </XPBannerContext.Provider>
  );
};

export const useXPBanner = (): XPBannerContextType => {
  const context = useContext(XPBannerContext);
  if (!context) {
    throw new Error('useXPBanner must be used within an XPBannerProvider');
  }
  return context;
};

// XP Banner Component
import { ThemedText } from '@/components/ThemedTextNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { calculateXPProgress } from '@/lib/store';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

interface XPBannerProps {
  visible: boolean;
  xpData: XPGainData | null;
  onAnimationComplete?: () => void;
}

const AnimatedXPCounter: React.FC<{ from: number; to: number; duration: number; style: any }> = ({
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

const XPBanner: React.FC<XPBannerProps> = ({
  visible,
  xpData,
  onAnimationComplete,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;
  const [showXPCounter, setShowXPCounter] = useState(false);
  
  const primaryColor = useThemeColor('primary');
  const successColor = useThemeColor('success');
  const warningColor = useThemeColor('warning');
  const textColor = useThemeColor('text');
  const backgroundCard = useThemeColor('backgroundCard');
  const borderColor = useThemeColor('border');
  
  useEffect(() => {
    if (visible && xpData) {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(-100);
      progressAnim.setValue(0);
      sparkleAnim.setValue(0);
      
      // Start banner slide down and fade in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: false,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: false,
        }),
      ]).start(() => {
        // Show XP counter animation and progress bar
        setShowXPCounter(true);
        
        // Animate progress bar
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: false,
        }).start();
        
        // Add sparkle animation
        Animated.loop(
          Animated.sequence([
            Animated.timing(sparkleAnim, {
              toValue: 1,
              duration: 800,
              useNativeDriver: false,
            }),
            Animated.timing(sparkleAnim, {
              toValue: 0,
              duration: 800,
              useNativeDriver: false,
            }),
          ]),
          { iterations: 3 }
        ).start();
        
        // Hold for a moment, then slide up
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 500,
              useNativeDriver: false,
            }),
            Animated.timing(slideAnim, {
              toValue: -100,
              duration: 500,
              useNativeDriver: false,
            }),
          ]).start(() => {
            setShowXPCounter(false);
            onAnimationComplete?.();
          });
        }, 3000); // Extended time to see the animation
      });
    }
  }, [visible, xpData, fadeAnim, slideAnim, progressAnim, sparkleAnim, onAnimationComplete]);

  if (!visible || !xpData) {
    return null;
  }

  // Calculate progress data for the bar
  const oldProgress = calculateXPProgress(xpData.oldXP);
  const newProgress = calculateXPProgress(xpData.newXP);
  const leveledUp = newProgress.level > oldProgress.level;
  
  // Create animated width value
  const animatedWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [`${(oldProgress.progress * 100)}%`, `${(newProgress.progress * 100)}%`],
  });

  // Sparkle animation values
  const sparkleOpacity = sparkleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 1, 0],
  });

  const sparkleScale = sparkleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 1.2, 0.8],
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
      <View style={[styles.banner, { 
        backgroundColor: backgroundCard + 'F0', // Add opacity to theme card color
        borderColor: borderColor + '80' // Add opacity to theme border color
      }]}>
        <View style={styles.content}>
          {/* Visual Effects - No Emojis */}

          {/* Quest name */}
          <ThemedText style={[styles.questName, { color: textColor }]}>
            {xpData.questName}
          </ThemedText>
          
          {/* XP gain */}
          <View style={styles.xpSection}>
            <ThemedText style={[styles.xpGainText, { color: warningColor }]}>
              +{xpData.amount} XP
            </ThemedText>
            
            {/* Animated XP counter */}
            {showXPCounter && (
              <AnimatedXPCounter
                from={xpData.oldXP}
                to={xpData.newXP}
                duration={1500}
                style={[styles.xpCounter, { 
                  backgroundColor: primaryColor + '30',
                  borderColor: primaryColor + '60',
                  color: textColor 
                }]}
              />
            )}
          </View>

          {/* XP Progress Bar */}
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <ThemedText style={[styles.levelText, { color: primaryColor }]}>
                {leveledUp ? `Level ${oldProgress.level} → ${newProgress.level}` : `Level ${newProgress.level}`}
              </ThemedText>
              <ThemedText style={[styles.xpText, { color: textColor }]}>
                {newProgress.currentLevelXP} / {newProgress.nextLevelXP} XP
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
                    backgroundColor: leveledUp ? successColor : warningColor,
                    width: animatedWidth,
                  }
                ]}
              />
            </View>
          </View>

          {/* Level up indicator if applicable */}
          {leveledUp && (
            <ThemedText style={[styles.levelUp, { color: successColor }]}>
              Level Up! You reached Level {newProgress.level}!
            </ThemedText>
          )}
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  banner: {
    marginHorizontal: 16,
    marginTop: 60, // Account for status bar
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
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  xpSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 20,
  },
  xpGainText: {
    fontSize: 28,
    fontWeight: '900',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  xpCounter: {
    fontSize: 20,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 90,
    textAlign: 'center',
    borderWidth: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  progressSection: {
    width: '100%',
    marginBottom: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  levelText: {
    fontSize: 16,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  xpText: {
    fontSize: 14,
    fontWeight: '600',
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
  levelUp: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 16,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  sparkle: {
    position: 'absolute',
    fontSize: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
});