import { AVATAR_OPTIONS } from './Avatars';
import { allThemes } from './Themes';

export type RewardType = 'theme' | 'avatar';
export type RewardTier = 'basic' | 'advanced' | 'premium';
export type RewardRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface LevelReward {
  id: string;
  reward_type: RewardType;
  reward_id: string;
  name: string;
  description?: string;
  rarity: RewardRarity;
  tier: RewardTier;
  is_default?: boolean; // For items that are unlocked by default
}

export interface UserLevelUnlock {
  id: string;
  profile_id: string;
  level_reward_id: string;
  unlocked_at_level: number;
  unlocked_at: string;
  level_reward?: LevelReward;
}

// Define the reward pool organized by tiers
export const REWARD_POOL: LevelReward[] = [
  // DEFAULT REWARDS (always unlocked)
  {
    id: 'default_warrior_avatar',
    reward_type: 'avatar',
    reward_id: 'warrior_male',
    name: 'Warrior Avatar',
    description: 'Your first adventure companion - brave and mighty champion',
    rarity: 'common',
    tier: 'basic',
    is_default: true,
  },

  // BASIC TIER (Levels 1-29) - Common and some rare items
  {
    id: 'basic_village_theme',
    reward_type: 'theme',
    reward_id: 'village',
    name: 'Cozy Village Theme',
    description: 'Warm and welcoming village atmosphere',
    rarity: 'common',
    tier: 'basic',
  },
  {
    id: 'basic_archer_avatar',
    reward_type: 'avatar',
    reward_id: 'archer_male',
    name: 'Archer Avatar',
    description: 'Precise and skilled ranger',
    rarity: 'common',
    tier: 'basic',
  },
  {
    id: 'basic_mage_avatar',
    reward_type: 'avatar',
    reward_id: 'mage_male',
    name: 'Mage Avatar',
    description: 'Master of magical arts',
    rarity: 'common',
    tier: 'basic',
  },
  {
    id: 'basic_nature_theme',
    reward_type: 'theme',
    reward_id: 'nature-green',
    name: 'Nature Green Theme',
    description: 'Fresh and natural green environment',
    rarity: 'common',
    tier: 'basic',
  },

  // ADVANCED TIER (Levels 30-59) - Rare and epic items
  {
    id: 'advanced_forest_theme',
    reward_type: 'theme',
    reward_id: 'forest',
    name: 'Mystic Forest Theme',
    description: 'Enchanted woodland adventure',
    rarity: 'rare',
    tier: 'advanced',
  },
  {
    id: 'advanced_rogue_avatar',
    reward_type: 'avatar',
    reward_id: 'rouge_male',
    name: 'Rogue Avatar',
    description: 'Stealthy shadow dancer',
    rarity: 'rare',
    tier: 'advanced',
  },
  {
    id: 'advanced_purple_forest_theme',
    reward_type: 'theme',
    reward_id: 'purple-forest',
    name: 'Purple Forest Theme',
    description: 'Mystical fairy realm',
    rarity: 'epic',
    tier: 'advanced',
  },
  {
    id: 'advanced_port_theme',
    reward_type: 'theme',
    reward_id: 'port',
    name: 'Seaside Port Theme',
    description: 'Set sail for nautical adventures',
    rarity: 'rare',
    tier: 'advanced',
  },

  // PREMIUM TIER (Levels 60+) - Epic and legendary items
  {
    id: 'premium_fort_theme',
    reward_type: 'theme',
    reward_id: 'fort',
    name: 'Ancient Fort Theme',
    description: 'Defend your stronghold with honor',
    rarity: 'epic',
    tier: 'premium',
  },
  {
    id: 'premium_ocean_theme',
    reward_type: 'theme',
    reward_id: 'ocean',
    name: 'Deep Ocean Theme',
    description: 'Dive into the endless blue depths',
    rarity: 'legendary',
    tier: 'premium',
  },
  {
    id: 'premium_dungeon_theme',
    reward_type: 'theme',
    reward_id: 'dungeon',
    name: 'Dark Dungeon Theme',
    description: 'Mysterious underground realm',
    rarity: 'epic',
    tier: 'premium',
  },
];

// Helper functions for the new tiered system

/**
 * Get the tier available for a user at their current level
 */
export const getUserTier = (level: number): RewardTier => {
  if (level >= 60) return 'premium';
  if (level >= 30) return 'advanced';
  return 'basic';
};

/**
 * Get all available tiers for a user at their current level
 */
export const getAvailableTiers = (level: number): RewardTier[] => {
  const tiers: RewardTier[] = ['basic'];
  if (level >= 30) tiers.push('advanced');
  if (level >= 60) tiers.push('premium');
  return tiers;
};

/**
 * Get all rewards available for a user's current level (all tiers they have access to)
 */
export const getAvailableRewards = (level: number): LevelReward[] => {
  const availableTiers = getAvailableTiers(level);
  return REWARD_POOL.filter(reward => 
    !reward.is_default && availableTiers.includes(reward.tier)
  );
};

/**
 * Get all default rewards (always unlocked)
 */
export const getDefaultRewards = (): LevelReward[] => {
  return REWARD_POOL.filter(reward => reward.is_default);
};

/**
 * Check if a level is a reward level (every 5 levels)
 */
export const isRewardLevel = (level: number): boolean => {
  return level > 0 && level % 5 === 0;
};

/**
 * Get a random reward from available pool for user's level
 * Excludes rewards the user has already unlocked
 */
export const getRandomRewardForLevel = (
  level: number, 
  unlockedRewardIds: string[]
): LevelReward | null => {
  const availableRewards = getAvailableRewards(level);
  const unlockedIds = new Set(unlockedRewardIds);
  
  const eligibleRewards = availableRewards.filter(reward => 
    !unlockedIds.has(reward.id)
  );
  
  if (eligibleRewards.length === 0) return null;
  
  // Weight by rarity (lower rarity = higher chance)
  const weightedRewards: LevelReward[] = [];
  eligibleRewards.forEach(reward => {
    let weight = 1;
    switch (reward.rarity) {
      case 'common': weight = 100; break;
      case 'rare': weight = 50; break;
      case 'epic': weight = 20; break;
      case 'legendary': weight = 5; break;
    }
    
    for (let i = 0; i < weight; i++) {
      weightedRewards.push(reward);
    }
  });
  
  const randomIndex = Math.floor(Math.random() * weightedRewards.length);
  return weightedRewards[randomIndex];
};

/**
 * Get rewards by type
 */
export const getRewardsByType = (type: RewardType): LevelReward[] => {
  return REWARD_POOL.filter(reward => reward.reward_type === type);
};

/**
 * Get rewards by rarity
 */
export const getRewardsByRarity = (rarity: RewardRarity): LevelReward[] => {
  return REWARD_POOL.filter(reward => reward.rarity === rarity);
};

/**
 * Get rewards by tier
 */
export const getRewardsByTier = (tier: RewardTier): LevelReward[] => {
  return REWARD_POOL.filter(reward => reward.tier === tier);
};

/**
 * Get all milestone levels (every 5 levels)
 */
export const getLevelMilestones = (): number[] => {
  const milestones: number[] = [];
  for (let i = 5; i <= 100; i += 5) {
    milestones.push(i);
  }
  return milestones;
};

/**
 * Get the next reward level for a user
 */
export const getNextRewardLevel = (currentLevel: number): number | null => {
  const nextMilestone = Math.ceil((currentLevel + 1) / 5) * 5;
  return nextMilestone <= 100 ? nextMilestone : null;
};

/**
 * Validation functions
 */
export const validateRewardReferences = (): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // Check theme references
  const validThemeIds = allThemes.map(theme => theme.id);
  const themeRewards = REWARD_POOL.filter(r => r.reward_type === 'theme');
  
  themeRewards.forEach(reward => {
    if (!validThemeIds.includes(reward.reward_id)) {
      errors.push(`Invalid theme ID: ${reward.reward_id} in reward ${reward.id}`);
    }
  });
  
  // Check avatar references
  const validAvatarIds = AVATAR_OPTIONS.map(avatar => avatar.id);
  const avatarRewards = REWARD_POOL.filter(r => r.reward_type === 'avatar');
  
  avatarRewards.forEach(reward => {
    if (!validAvatarIds.includes(reward.reward_id)) {
      errors.push(`Invalid avatar ID: ${reward.reward_id} in reward ${reward.id}`);
    }
  });
  
  return {
    valid: errors.length === 0,
    errors
  };
};

// For backward compatibility, export the pool as LEVEL_REWARDS
export const LEVEL_REWARDS = REWARD_POOL;

// Export helper for getting rewards for a specific level (now returns empty since we use random)
export const getRewardsForLevel = (level: number): LevelReward[] => {
  // In the new system, specific levels don't have fixed rewards
  // This is kept for backward compatibility
  return [];
};

/**
 * Helper functions for rarity display and styling
 */
export const getRarityColor = (rarity: RewardRarity): string => {
  switch (rarity) {
    case 'common': return '#22c55e'; // green-500
    case 'rare': return '#3b82f6'; // blue-500
    case 'epic': return '#a855f7'; // purple-500
    case 'legendary': return '#f59e0b'; // amber-500
    default: return '#6b7280'; // gray-500
  }
};

export const getRarityDisplay = (rarity: RewardRarity): string => {
  return rarity.charAt(0).toUpperCase() + rarity.slice(1);
};

export const getRarityEmoji = (rarity: RewardRarity): string => {
  switch (rarity) {
    case 'common': return '⚪';
    case 'rare': return '🔵';
    case 'epic': return '🟣';
    case 'legendary': return '🟡';
    default: return '⚪';
  }
};