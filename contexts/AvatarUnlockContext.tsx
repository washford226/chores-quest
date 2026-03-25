import React, { createContext, ReactNode, useContext, useState } from 'react';

export interface AvatarUnlock {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt: string;
  iconKey?: string;
  previewImage?: string;
}

interface AvatarUnlockContextType {
  showAvatarUnlock: (avatar: AvatarUnlock) => void;
  hideAvatarUnlock: () => void;
  isVisible: boolean;
}

const AvatarUnlockContext = createContext<AvatarUnlockContextType | undefined>(undefined);

interface AvatarUnlockProviderProps {
  children: ReactNode;
}

export const AvatarUnlockProvider: React.FC<AvatarUnlockProviderProps> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentAvatar, setCurrentAvatar] = useState<AvatarUnlock | null>(null);

  const showAvatarUnlock = (avatar: AvatarUnlock) => {
    setCurrentAvatar(avatar);
    setIsVisible(true);
    console.log(`🎭 Showing avatar unlock notification for "${avatar.name}"`);
  };

  const hideAvatarUnlock = () => {
    setIsVisible(false);
    // Clear after animation completes
    setTimeout(() => {
      setCurrentAvatar(null);
    }, 300);
  };

  return (
    <AvatarUnlockContext.Provider value={{
      showAvatarUnlock,
      hideAvatarUnlock,
      isVisible,
    }}>
      {children}
      <AvatarUnlockBanner
        visible={isVisible}
        avatar={currentAvatar}
        onAnimationComplete={hideAvatarUnlock}
      />
    </AvatarUnlockContext.Provider>
  );
};

export const useAvatarUnlock = () => {
  const context = useContext(AvatarUnlockContext);
  if (!context) {
    throw new Error('useAvatarUnlock must be used within an AvatarUnlockProvider');
  }
  return context;
};

// Avatar Unlock Banner Component
import { ThemedText } from '@/components/ThemedTextNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useEffect, useRef } from 'react';
import { Animated, Image, View } from 'react-native';

interface AvatarUnlockBannerProps {
  visible: boolean;
  avatar: AvatarUnlock | null;
  onAnimationComplete?: () => void;
}

const AvatarUnlockBanner: React.FC<AvatarUnlockBannerProps> = ({
  visible,
  avatar,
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
    if (visible && avatar) {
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
  }, [visible, avatar, onAnimationComplete, fadeAnim, slideAnim, glowAnim]);

  if (!visible || !avatar) return null;

  const rarityColor = rarityColors[avatar.rarity];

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

  // Get avatar image path
  const getAvatarImagePath = (iconKey?: string) => {
    if (!iconKey) return require('@/assets/images/avatars/warrior_male.png'); // Default
    
    switch (iconKey) {
      case 'warrior_male':
      case 'warrior':
        return require('@/assets/images/avatars/warrior_male.png');
      case 'mage_male':
      case 'mage':
        return require('@/assets/images/avatars/mage_male.png');
      case 'archer_male':
      case 'archer':
        return require('@/assets/images/avatars/archer_male.png');
      case 'rouge_male':
      case 'rogue':
        return require('@/assets/images/avatars/rouge_male.png');
      default:
        return require('@/assets/images/avatars/warrior_male.png');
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
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {/* Avatar Image - Circular with Enhanced Glow */}
          <Animated.View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            overflow: 'hidden',
            borderWidth: 3,
            borderColor: rarityColor,
            backgroundColor: 'white',
            shadowColor: rarityColor,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: glowShadowOpacity,
            shadowRadius: glowShadowRadius,
            elevation: 8,
            transform: [{ scale: glowScale }],
          }}>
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
              borderColor: rarityColor,
              shadowColor: rarityColor,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: glowShadowOpacity,
              shadowRadius: 20,
              opacity: 0.6,
            }} />
            
            <Image
              source={getAvatarImagePath(avatar.iconKey)}
              style={{
                width: '100%',
                height: '100%',
                resizeMode: 'cover',
              }}
            />
          </Animated.View>

          {/* Content */}
          <View style={{ marginTop: 12, alignItems: 'center' }}>
            <ThemedText style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: textColor,
              textAlign: 'center',
            }}>
              🎭 New Avatar Unlocked!
            </ThemedText>
            <ThemedText style={{
              fontSize: 16,
              color: rarityColor,
              textAlign: 'center',
              fontWeight: '600',
              marginTop: 4,
            }}>
              {avatar.name}
            </ThemedText>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};