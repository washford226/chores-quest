import React, { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

interface SimpleAnimatedDragonProps {
  mood: 'happy' | 'sad' | 'neutral' | 'excited' | 'sleeping';
  size?: number;
}

export function SimpleAnimatedDragon({ mood, size = 120 }: SimpleAnimatedDragonProps) {
  const [animatedValue] = useState(new Animated.Value(0));
  const [currentFrame, setCurrentFrame] = useState(0);

  // Simple frame-based animation
  const frames = {
    happy: ['🐉', '🤩', '🐲', '😊'],
    sad: ['😢', '🐉', '😔', '🐲'],
    neutral: ['🐉', '🐲'],
    excited: ['🤩', '✨', '🐉', '🎉', '🐲'],
    sleeping: ['😴', '💤', '🐉', '💤']
  };

  useEffect(() => {
    const animate = () => {
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => animate());
    };

    animate();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFrame(prev => (prev + 1) % frames[mood].length);
    }, 800);

    return () => clearInterval(interval);
  }, [mood]);

  const scale = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.1],
  });

  const rotate = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', mood === 'happy' ? '5deg' : '0deg'],
  });

  return (
    <Animated.View
      style={{
        transform: [{ scale }, { rotate }],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.Text style={{ fontSize: size, textAlign: 'center' }}>
        {frames[mood][currentFrame]}
      </Animated.Text>
    </Animated.View>
  );
}