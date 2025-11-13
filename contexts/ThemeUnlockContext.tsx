import { useThemeColor } from '@/contexts/ThemeContext';
import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Image, Text, View } from 'react-native';

export interface ThemeUnlock {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  previewColors: string[];
  backgroundImage?: any;
}

interface ThemeUnlockContextType {
  showThemeUnlock: (theme: ThemeUnlock) => void;
  hideThemeUnlock: () => void;
  isVisible: boolean;
}

const ThemeUnlockContext = createContext<ThemeUnlockContextType | undefined>(undefined);

interface ThemeUnlockProviderProps {
  children: ReactNode;
}

export const ThemeUnlockProvider: React.FC<ThemeUnlockProviderProps> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<ThemeUnlock | null>(null);

  const showThemeUnlock = (theme: ThemeUnlock) => {
    setCurrentTheme(theme);
    setIsVisible(true);
    console.log(`🎨 Showing theme unlock notification for "${theme.name}"`);
  };

  const hideThemeUnlock = () => {
    setIsVisible(false);
    // Clear after animation completes
    setTimeout(() => {
      setCurrentTheme(null);
    }, 300);
  };

  return (
    <ThemeUnlockContext.Provider value={{
      showThemeUnlock,
      hideThemeUnlock,
      isVisible,
    }}>
      {children}
      <ThemeUnlockBanner
        visible={isVisible}
        theme={currentTheme}
        onAnimationComplete={hideThemeUnlock}
      />
    </ThemeUnlockContext.Provider>
  );
};

export const useThemeUnlock = () => {
  const context = useContext(ThemeUnlockContext);
  if (!context) {
    throw new Error('useThemeUnlock must be used within a ThemeUnlockProvider');
  }
  return context;
};

// Theme Unlock Banner Component
interface ThemeUnlockBannerProps {
  visible: boolean;
  theme: ThemeUnlock | null;
  onAnimationComplete?: () => void;
}

const ThemeUnlockBanner: React.FC<ThemeUnlockBannerProps> = ({
  visible,
  theme,
  onAnimationComplete,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const glowLoopRef = useRef<any>(null); // Store reference to the glow loop animation
  
  const successColor = useThemeColor('success');
  const textColor = useThemeColor('text');
  
  const rarityColors = {
    common: '#6B7280',
    rare: '#3B82F6', 
    epic: '#8B5CF6',
    legendary: '#F59E0B'
  };

  useEffect(() => {
    if (visible && theme) {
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
  }, [visible, theme, onAnimationComplete, fadeAnim, slideAnim, glowAnim]);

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

  if (!visible || !theme) return null;

  const rarityColor = rarityColors[theme.rarity];

  // Get theme background image path
  const getThemeImagePath = (themeName: string) => {
    switch (themeName.toLowerCase()) {
      case 'dungeon':
        return require('@/assets/images/themes/backgrounds/Dungeon.jpg');
      case 'forest':
        return require('@/assets/images/themes/backgrounds/Forest.jpg');
      case 'fort':
        return require('@/assets/images/themes/backgrounds/Fort.jpg');
      case 'ocean':
        return require('@/assets/images/themes/backgrounds/Ocean.jpg');
      case 'port':
        return require('@/assets/images/themes/backgrounds/Port.jpg');
      case 'purple forest':
        return require('@/assets/images/themes/backgrounds/Purple_Forest.jpg');
      case 'village':
        return require('@/assets/images/themes/backgrounds/Village.jpg');
      default:
        return require('@/assets/images/themes/backgrounds/Forest.jpg'); // Default
    }
  };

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
          {/* Theme Preview Image - Circular with Enhanced Glow */}
          <Animated.View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              overflow: 'hidden',
              borderWidth: 3,
              borderColor: theme.primaryColor,
              backgroundColor: 'white',
              shadowColor: theme.primaryColor,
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
              borderColor: theme.primaryColor,
              shadowColor: theme.primaryColor,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: glowShadowOpacity,
              shadowRadius: 20,
              opacity: 0.6,
            }} />

            <Image
              source={theme.backgroundImage || getThemeImagePath(theme.name)}
              style={{
                width: '100%',
                height: '100%',
                resizeMode: 'cover',
              }}
            />
          </Animated.View>

          {/* Text Content */}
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
              Theme Unlocked!
            </Text>
            <Text style={{
              fontSize: 14,
              color: theme.primaryColor,
              textAlign: 'center',
              fontWeight: '600',
              textShadowColor: 'rgba(0,0,0,0.75)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 2,
            }}>
              {theme.name}
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

export default ThemeUnlockContext;