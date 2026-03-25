import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { ThemedText } from './ThemedTextNew';

interface PointsAnimationProps {
  visible: boolean;
  points: number;
  onComplete?: () => void;
  style?: any;
}

export const PointsAnimation: React.FC<PointsAnimationProps> = ({
  visible,
  points,
  onComplete,
  style
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (visible) {
      // Reset values
      fadeAnim.setValue(0);
      translateY.setValue(0);
      scale.setValue(0.8);

      // Start animation sequence
      Animated.sequence([
        // Fade in and scale up
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(scale, {
            toValue: 1.2,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
        ]),
        // Hold for a moment
        Animated.delay(800),
        // Float up and fade out
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: -50,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 0.8,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        if (onComplete) {
          onComplete();
        }
      });
    }
  }, [visible, points]);

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          zIndex: 1000,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: fadeAnim,
          transform: [
            { translateY: translateY },
            { scale: scale }
          ]
        },
        style
      ]}
      pointerEvents="none"
    >
      <View
        style={{
          backgroundColor: '#10b981',
          borderRadius: 20,
          paddingHorizontal: 16,
          paddingVertical: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
          borderWidth: 2,
          borderColor: '#ffffff',
        }}
      >
        <ThemedText
          style={{
            color: 'white',
            fontSize: 18,
            fontWeight: 'bold',
            textAlign: 'center'
          }}
        >
          +{points} 🏆
        </ThemedText>
      </View>
      
      {/* Sparkle effects */}
      <View style={{ position: 'absolute', top: -10, left: -10 }}>
        <ThemedText style={{ fontSize: 16 }}>✨</ThemedText>
      </View>
      <View style={{ position: 'absolute', top: -5, right: -15 }}>
        <ThemedText style={{ fontSize: 12 }}>⭐</ThemedText>
      </View>
      <View style={{ position: 'absolute', bottom: -8, left: -5 }}>
        <ThemedText style={{ fontSize: 14 }}>💫</ThemedText>
      </View>
      <View style={{ position: 'absolute', bottom: -10, right: -10 }}>
        <ThemedText style={{ fontSize: 10 }}>✨</ThemedText>
      </View>
    </Animated.View>
  );
};

export default PointsAnimation;