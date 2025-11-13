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
  const [showXPCounter, setShowXPCounter] = useState(false);
  
  const primaryColor = useThemeColor('primary');
  const successColor = useThemeColor('success');
  const textColor = useThemeColor('text');
  
  useEffect(() => {
    if (visible && xpData) {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(-100);
      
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
        // Show XP counter animation
        setShowXPCounter(true);
        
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
        }, 2500);
      });
    }
  }, [visible, xpData, fadeAnim, slideAnim, onAnimationComplete]);

  if (!visible || !xpData) {
    return null;
  }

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
      <View style={[styles.banner, { borderColor: primaryColor }]}>
        <View style={styles.content}>
          {/* Quest name */}
          <ThemedText style={[styles.questName, { color: textColor }]}>
            {xpData.questName}
          </ThemedText>
          
          {/* XP gain */}
          <View style={styles.xpSection}>
            <ThemedText style={[styles.xpGainText, { color: successColor }]}>
              +{xpData.amount} XP
            </ThemedText>
            
            {/* Animated XP counter */}
            {showXPCounter && (
              <AnimatedXPCounter
                from={xpData.oldXP}
                to={xpData.newXP}
                duration={1500}
                style={[styles.xpCounter, { color: primaryColor }]}
              />
            )}
          </View>

          {/* Level up indicator if applicable */}
          {xpData.leveledUp && (
            <ThemedText style={[styles.levelUp, { color: successColor }]}>
              🎉 Level {xpData.newLevel}!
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
    marginHorizontal: 20,
    marginTop: 60, // Account for status bar
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  content: {
    padding: 16,
    alignItems: 'center',
  },
  questName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  xpSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  xpGainText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  xpCounter: {
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 60,
    textAlign: 'center',
  },
  levelUp: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 8,
  },
});