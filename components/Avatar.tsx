import React from 'react';
import { Image, View } from 'react-native';
import { getAvatarImage, isEmojiAvatar, isImageAvatar } from '../constants/Avatars';
import { ThemedText } from './ThemedText';

interface AvatarProps {
  avatar?: string;
  size?: number;
  fallbackEmoji?: string;
  style?: any;
}

export function Avatar({ 
  avatar, 
  size = 60, 
  fallbackEmoji = '⚔️',
  style 
}: AvatarProps) {
  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  };

  // DEBUG: Log what avatar prop is being passed
  console.log('Avatar component - avatar prop:', avatar);
  console.log('Avatar component - isImageAvatar:', isImageAvatar(avatar || ''));
  console.log('Avatar component - isEmojiAvatar:', isEmojiAvatar(avatar || ''));

  // If no avatar provided, show fallback emoji
  if (!avatar) {
    console.log('Avatar component - No avatar provided, showing fallback');
    return (
      <View style={[containerStyle, style]}>
        <ThemedText style={{ fontSize: size * 0.6 }}>
          {fallbackEmoji}
        </ThemedText>
      </View>
    );
  }

  // If it's an emoji avatar, show the emoji
  if (isEmojiAvatar(avatar)) {
    console.log('Avatar component - Showing emoji avatar:', avatar);
    return (
      <View style={[containerStyle, style]}>
        <ThemedText style={{ fontSize: size * 0.6 }}>
          {avatar}
        </ThemedText>
      </View>
    );
  }

  // If it's an image avatar, show the image
  if (isImageAvatar(avatar)) {
    const avatarImage = getAvatarImage(avatar);
    console.log('Avatar component - Showing image avatar:', avatar, 'Image found:', !!avatarImage);
    if (avatarImage) {
      return (
        <View style={[containerStyle, style]}>
          <Image 
            source={avatarImage} 
            style={{
              width: size * 0.9,
              height: size * 0.9,
              borderRadius: (size * 0.9) / 2,
            }}
            resizeMode="cover"
          />
        </View>
      );
    }
  }

  // Fallback to emoji if avatar string doesn't match anything
  console.log('Avatar component - Fallback to emoji for avatar:', avatar);
  return (
    <View style={[containerStyle, style]}>
      <ThemedText style={{ fontSize: size * 0.6 }}>
        {fallbackEmoji}
      </ThemedText>
    </View>
  );
}