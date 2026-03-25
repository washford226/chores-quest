export interface AvatarOption {
  id: string;
  name: string;
  image: any; // require() result
  category: 'male' | 'female' | 'neutral';
}

// Import avatar images
const avatarImages = {
  archer_male: require('../assets/images/avatars/archer_male.png'),
  mage_male: require('../assets/images/avatars/mage_male.png'),
  rouge_male: require('../assets/images/avatars/rouge_male.png'),
  warrior_male: require('../assets/images/avatars/warrior_male.png'),
};

// Define available avatars
export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: 'archer_male',
    name: 'Archer',
    image: avatarImages.archer_male,
    category: 'male'
  },
  {
    id: 'mage_male',
    name: 'Mage',
    image: avatarImages.mage_male,
    category: 'male'
  },
  {
    id: 'rouge_male',
    name: 'Rogue',
    image: avatarImages.rouge_male,
    category: 'male'
  },
  {
    id: 'warrior_male',
    name: 'Warrior',
    image: avatarImages.warrior_male,
    category: 'male'
  }
];

// Utility functions
export const getAvatarById = (id: string): AvatarOption | undefined => {
  return AVATAR_OPTIONS.find(avatar => avatar.id === id);
};

export const getAvatarImage = (avatarId: string) => {
  const avatar = getAvatarById(avatarId);
  return avatar?.image;
};

export const getDefaultAvatar = (): AvatarOption => {
  return AVATAR_OPTIONS.find(avatar => avatar.id === 'warrior_male') || AVATAR_OPTIONS[0]; // Default to warrior_male
};

// For backward compatibility with emoji avatars
export const EMOJI_AVATARS = ['👦', '👧', '🧒', '🦸‍♂️', '🦸‍♀️', '🧙‍♂️', '🧙‍♀️', '🦄', '🐻', '🦊', '🐼', '🦁'];

export const isEmojiAvatar = (avatar: string): boolean => {
  return EMOJI_AVATARS.includes(avatar);
};

export const isImageAvatar = (avatar: string): boolean => {
  return AVATAR_OPTIONS.some(option => option.id === avatar);
};

// Migration utilities
export const migrateEmojiToImageAvatar = (emojiAvatar: string): string => {
  // Map common emoji avatars to image avatars
  const emojiToImageMap: Record<string, string> = {
    '👦': 'archer_male',
    '🧒': 'mage_male', 
    '🦸‍♂️': 'warrior_male',
    '🧙‍♂️': 'mage_male',
    '🦁': 'warrior_male',
    '🐻': 'warrior_male',
    '🦊': 'rouge_male',
  };
  
  return emojiToImageMap[emojiAvatar] || getDefaultAvatar().id;
};