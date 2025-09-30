/**
 * Dragon Pet Component
 * Animated pet dragon with different moods and interactions
 */

import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import React, { useState } from 'react';
import { Dimensions, StyleSheet, TouchableOpacity, View } from 'react-native';

const { width, height } = Dimensions.get('window');

export type DragonMood = 'happy' | 'neutral' | 'sad' | 'excited' | 'sleeping';
export type DragonAction = 'idle' | 'eating' | 'being_petted' | 'playing';

interface DragonPetProps {
  mood?: DragonMood;
  onFeed?: () => void;
  onPet?: () => void;
  onPlay?: () => void;
}

export const DragonPet: React.FC<DragonPetProps> = ({
  mood = 'neutral',
  onFeed,
  onPet,
  onPlay,
}) => {
  const [currentAction, setCurrentAction] = useState<DragonAction>('idle');
  const [isInteracting, setIsInteracting] = useState(false);
  
  const primaryColor = useThemeColor('primary');
  const successColor = useThemeColor('success');
  const backgroundCard = useThemeColor('backgroundCard');

  // Temporary dragon emojis until we have proper Lottie animations
  const getDragonEmoji = () => {
    if (currentAction !== 'idle') {
      switch (currentAction) {
        case 'eating':
          return '🐉🍖'; // Dragon eating
        case 'being_petted':
          return '😊🐉'; // Happy dragon being petted
        case 'playing':
          return '🤸‍♂️🐉'; // Playful dragon
        default:
          return '🐉';
      }
    }
    
    // Return different emojis based on mood
    switch (mood) {
      case 'happy':
        return '😊🐉';
      case 'sad':
        return '😢🐉';
      case 'excited':
        return '🤩🐉';
      case 'sleeping':
        return '😴🐉';
      default:
        return '🐉'; // Neutral
    }
  };

  const handleFeed = async () => {
    if (isInteracting) return;
    
    setIsInteracting(true);
    setCurrentAction('eating');
    
    // Return to idle after animation
    setTimeout(() => {
      setCurrentAction('idle');
      setIsInteracting(false);
      onFeed?.();
    }, 3000); // 3 second feeding animation
  };

  const handlePet = async () => {
    if (isInteracting) return;
    
    setIsInteracting(true);
    setCurrentAction('being_petted');
    
    // Return to idle after animation
    setTimeout(() => {
      setCurrentAction('idle');
      setIsInteracting(false);
      onPet?.();
    }, 2500); // 2.5 second petting animation
  };

  const handlePlay = async () => {
    if (isInteracting) return;
    
    setIsInteracting(true);
    setCurrentAction('playing');
    
    // Return to idle after animation
    setTimeout(() => {
      setCurrentAction('idle');
      setIsInteracting(false);
      onPlay?.();
    }, 4000); // 4 second playing animation
  };

  // Get mood emoji for current state
  const getMoodEmoji = () => {
    switch (mood) {
      case 'happy': return '😊';
      case 'sad': return '😢';
      case 'excited': return '🤩';
      case 'sleeping': return '😴';
      default: return '😐';
    }
  };

  // Get mood description
  const getMoodDescription = () => {
    switch (mood) {
      case 'happy': return 'Your dragon is happy!';
      case 'sad': return 'Your dragon needs attention';
      case 'excited': return 'Your dragon is excited!';
      case 'sleeping': return 'Shh... dragon is sleeping';
      default: return 'Your dragon is calm';
    }
  };

  return (
    <ThemedView style={styles.container}>
      {/* Dragon Display Area */}
      <View style={[styles.dragonContainer, { backgroundColor: backgroundCard }]}>
        {/* Temporary placeholder - replace with actual Lottie when ready */}
        <View style={styles.dragonPlaceholder}>
          <ThemedText style={styles.dragonEmoji}>{getDragonEmoji()}</ThemedText>
          <ThemedText style={styles.moodEmoji}>{getMoodEmoji()}</ThemedText>
        </View>
        
        {/* This will be your actual Lottie animation */}
        {/* 
        <LottieView
          ref={animationRef}
          source={getAnimationSource()}
          style={styles.lottieAnimation}
          autoPlay={currentAction === 'idle'}
          loop={currentAction === 'idle'}
          speed={1}
        />
        */}
        
        {/* Mood Status */}
        <ThemedText style={styles.moodText}>
          {getMoodDescription()}
        </ThemedText>
      </View>

      {/* Interaction Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: successColor }]}
          onPress={handleFeed}
          disabled={isInteracting}
        >
          <ThemedText style={styles.buttonText}>🍖 Feed</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: primaryColor }]}
          onPress={handlePet}
          disabled={isInteracting}
        >
          <ThemedText style={styles.buttonText}>👋 Pet</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: '#FF6B6B' }]}
          onPress={handlePlay}
          disabled={isInteracting}
        >
          <ThemedText style={styles.buttonText}>⚽ Play</ThemedText>
        </TouchableOpacity>
      </View>

      {/* Action Status */}
      {isInteracting && (
        <ThemedText style={styles.actionStatus}>
          {currentAction === 'eating' && '🍖 Dragon is eating...'}
          {currentAction === 'being_petted' && '👋 Dragon loves the attention!'}
          {currentAction === 'playing' && '⚽ Dragon is playing!'}
        </ThemedText>
      )}
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
  },
  dragonContainer: {
    width: width * 0.9,
    height: height * 0.5,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  dragonPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragonEmoji: {
    fontSize: 120,
    marginBottom: 10,
  },
  moodEmoji: {
    fontSize: 40,
    position: 'absolute',
    top: -20,
    right: -20,
  },
  lottieAnimation: {
    width: 300,
    height: 300,
  },
  moodText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 20,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 20,
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: 80,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  actionStatus: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 10,
  },
});