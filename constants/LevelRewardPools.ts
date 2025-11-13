/**
 * Level Reward Pool System
 * 
 * New flexible system where users unlock rewards every 5 levels
 * with random selection from available pools based on subscription status
 */

export interface RewardPoolItem {
  id: string;
  type: 'avatar' | 'theme';
  reward_id: string; // The actual avatar/theme ID
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  is_premium: boolean; // true = requires subscription
}

// Free reward pool (available to all users)
export const FREE_REWARD_POOL: RewardPoolItem[] = [
  // Free Avatars
  {
    id: 'free_warrior',
    type: 'avatar',
    reward_id: 'warrior_male',
    name: 'Warrior Avatar',
    description: 'Your first adventure companion - brave and mighty champion',
    rarity: 'common',
    is_premium: false,
  },
  {
    id: 'free_archer',
    type: 'avatar', 
    reward_id: 'archer_male',
    name: 'Archer Avatar',
    description: 'Precise and skilled ranger',
    rarity: 'common',
    is_premium: false,
  },
  {
    id: 'free_mage',
    type: 'avatar',
    reward_id: 'mage_male', 
    name: 'Mage Avatar',
    description: 'Master of magical arts',
    rarity: 'common',
    is_premium: false,
  },
  
  // Free Themes
  {
    id: 'free_village',
    type: 'theme',
    reward_id: 'village',
    name: 'Cozy Village Theme',
    description: 'Warm and welcoming village atmosphere',
    rarity: 'common',
    is_premium: false,
  },
  {
    id: 'free_nature',
    type: 'theme',
    reward_id: 'nature-green',
    name: 'Nature Green Theme', 
    description: 'Fresh and natural green environment',
    rarity: 'common',
    is_premium: false,
  },
  {
    id: 'free_forest',
    type: 'theme',
    reward_id: 'forest',
    name: 'Enchanted Forest Theme',
    description: 'Adventure awaits in the magical forest',
    rarity: 'rare',
    is_premium: false,
  },
];

// Premium reward pool (requires subscription)
export const PREMIUM_REWARD_POOL: RewardPoolItem[] = [
  // Premium Avatars
  {
    id: 'premium_rogue',
    type: 'avatar',
    reward_id: 'rouge_male',
    name: 'Rogue Avatar',
    description: 'Stealthy shadow dancer',
    rarity: 'rare',
    is_premium: true,
  },
  
  // Premium Themes
  {
    id: 'premium_purple_forest',
    type: 'theme',
    reward_id: 'purple-forest',
    name: 'Purple Forest Theme',
    description: 'Mysterious adventures in the enchanted purple woods',
    rarity: 'epic',
    is_premium: true,
  },
  {
    id: 'premium_port',
    type: 'theme', 
    reward_id: 'port',
    name: 'Seaside Port Theme',
    description: 'Set sail for adventure from the bustling port',
    rarity: 'rare',
    is_premium: true,
  },
  {
    id: 'premium_fort',
    type: 'theme',
    reward_id: 'fort', 
    name: 'Ancient Fort Theme',
    description: 'Defend your stronghold with honor',
    rarity: 'epic',
    is_premium: true,
  },
  {
    id: 'premium_ocean',
    type: 'theme',
    reward_id: 'ocean',
    name: 'Deep Ocean Theme',
    description: 'Dive into the endless blue depths',
    rarity: 'legendary',
    is_premium: true,
  },
  {
    id: 'premium_dungeon',
    type: 'theme',
    reward_id: 'dungeon',
    name: 'Dark Dungeon Theme',
    description: 'Mysterious underground realm',
    rarity: 'epic',
    is_premium: true,
  },
];

// Combined pools
export const ALL_REWARDS = [...FREE_REWARD_POOL, ...PREMIUM_REWARD_POOL];

/**
 * Check if a level is a reward milestone (every 5 levels)
 */
export function isRewardMilestone(level: number): boolean {
  return level > 0 && level % 5 === 0;
}

/**
 * Get available reward pool based on subscription status
 */
export function getAvailableRewardPool(isPremium: boolean): RewardPoolItem[] {
  return isPremium ? ALL_REWARDS : FREE_REWARD_POOL;
}

/**
 * Get rewards that user hasn't unlocked yet
 */
export function getUnlockedRewards(unlockedRewardIds: string[]): RewardPoolItem[] {
  return ALL_REWARDS.filter(reward => unlockedRewardIds.includes(reward.id));
}

/**
 * Get a random reward from available pool, excluding already unlocked ones
 */
export function getRandomAvailableReward(
  isPremium: boolean, 
  unlockedRewardIds: string[]
): RewardPoolItem | null {
  const availablePool = getAvailableRewardPool(isPremium);
  const unlockedPool = availablePool.filter(reward => !unlockedRewardIds.includes(reward.id));
  
  if (unlockedPool.length === 0) {
    return null; // All rewards unlocked
  }
  
  const randomIndex = Math.floor(Math.random() * unlockedPool.length);
  return unlockedPool[randomIndex];
}

/**
 * Calculate how many milestone levels a user has passed through
 */
export function getMilestoneLevelsPassed(oldLevel: number, newLevel: number): number[] {
  const milestones: number[] = [];
  
  for (let level = oldLevel + 1; level <= newLevel; level++) {
    if (isRewardMilestone(level)) {
      milestones.push(level);
    }
  }
  
  return milestones;
}