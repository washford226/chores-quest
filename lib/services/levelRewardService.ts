import {
    REWARD_POOL,
    getDefaultRewards,
    getRandomRewardForLevel,
    isRewardLevel,
    type LevelReward
} from '../../constants/LevelRewards';
import { supabase } from '../supabase';

export interface LevelUpRewardResult {
  unlockedRewards: LevelReward[];
  isRewardLevel: boolean;
  level: number;
}

/**
 * Check and unlock level-based rewards when a user levels up using the new tiered system
 * This should be called from the chore completion mutation when level increases
 */
export async function checkAndUnlockLevelRewards(
  profileId: string,
  oldLevel: number,
  newLevel: number
): Promise<LevelUpRewardResult> {
  const result: LevelUpRewardResult = {
    unlockedRewards: [],
    isRewardLevel: false,
    level: newLevel,
  };

  try {
    // Check each level between old and new for rewards (every 5 levels)
    for (let level = oldLevel + 1; level <= newLevel; level++) {
      if (isRewardLevel(level)) {
        result.isRewardLevel = true;
        
        // Get user's currently unlocked rewards
        const { data: existingUnlocks, error: checkError } = await supabase
          .from('user_level_unlocks')
          .select('level_reward_id')
          .eq('profile_id', profileId);
        
        if (checkError) {
          console.error('Error checking existing unlocks:', checkError);
          continue;
        }
        
        const unlockedIds = existingUnlocks?.map(unlock => unlock.level_reward_id) || [];
        
        // Get a random reward for this level
        const randomReward = getRandomRewardForLevel(level, unlockedIds);
        
        if (randomReward) {
          // Unlock the random reward
          const { error: unlockError } = await supabase
            .from('user_level_unlocks')
            .insert({
              profile_id: profileId,
              level_reward_id: randomReward.id,
              unlocked_at_level: level,
            });
          
          if (unlockError) {
            console.error('Error unlocking level reward:', unlockError);
          } else {
            result.unlockedRewards.push(randomReward);
            console.log(`🎉 Randomly unlocked at level ${level}: ${randomReward.name} (${randomReward.rarity})`);
          }
        } else {
          console.log(`📦 No more rewards to unlock at level ${level} (all available rewards already unlocked)`);
        }
      }
    }
    
    return result;
  } catch (error) {
    console.error('Error in checkAndUnlockLevelRewards:', error);
    return result;
  }
}

/**
 * Initialize level rewards for a new user
 * This unlocks all default rewards and should be called when a new profile is created
 */
export async function initializeUserLevelRewards(profileId: string): Promise<void> {
  try {
    // Check if user already has any level rewards unlocked
    const { data: existingUnlocks, error: checkError } = await supabase
      .from('user_level_unlocks')
      .select('id')
      .eq('profile_id', profileId)
      .limit(1);
    
    if (checkError) {
      console.error('Error checking existing level unlocks:', checkError);
      return;
    }
    
    // If user already has unlocks, don't initialize again
    if (existingUnlocks && existingUnlocks.length > 0) {
      return;
    }
    
    // Get all default rewards to unlock
    const defaultRewards = getDefaultRewards();
    
    if (defaultRewards.length > 0) {
      const unlockRecords = defaultRewards.map(reward => ({
        profile_id: profileId,
        level_reward_id: reward.id,
        unlocked_at_level: 1,
      }));
      
      const { error: unlockError } = await supabase
        .from('user_level_unlocks')
        .insert(unlockRecords);
      
      if (unlockError) {
        console.error('Error initializing default level rewards:', unlockError);
      } else {
        console.log(`🎉 Initialized ${defaultRewards.length} default rewards for new user:`, 
          defaultRewards.map(r => r.name).join(', '));
      }
    }
  } catch (error) {
    console.error('Error in initializeUserLevelRewards:', error);
  }
}

/**
 * Get all unlocked themes for a user (including defaults)
 */
export async function getUnlockedThemeIds(profileId: string): Promise<string[]> {
  try {
    const { data: unlocks, error } = await supabase
      .from('user_level_unlocks')
      .select('level_reward_id')
      .eq('profile_id', profileId);
    
    if (error) throw error;
    
    // Get unlocked theme IDs from the reward pool
    const unlockedThemeIds: string[] = [];
    
    if (unlocks) {
      for (const unlock of unlocks) {
        const rewardId = unlock.level_reward_id;
        const reward = REWARD_POOL.find(r => r.id === rewardId);
        if (reward && reward.reward_type === 'theme') {
          unlockedThemeIds.push(reward.reward_id);
        }
      }
    }
    
    // Always include default themes that should be available from start
    const defaultThemeIds = ['light-default', 'dark-default', 'modern-blue', 'nature-green', 'warm-orange'];
    
    return [...defaultThemeIds, ...unlockedThemeIds];
  } catch (error) {
    console.error('Error getting unlocked theme IDs:', error);
    // Return defaults if there's an error
    return ['light-default', 'dark-default', 'modern-blue', 'nature-green', 'warm-orange'];
  }
}

/**
 * Get all unlocked avatars for a user (including defaults)
 */
export async function getUnlockedAvatarIds(profileId: string): Promise<string[]> {
  try {
    const { data: unlocks, error } = await supabase
      .from('user_level_unlocks')
      .select('level_reward_id')
      .eq('profile_id', profileId);
    
    if (error) throw error;
    
    // Get unlocked avatar IDs from the reward pool
    const unlockedAvatarIds: string[] = [];
    
    if (unlocks) {
      for (const unlock of unlocks) {
        const rewardId = unlock.level_reward_id;
        const reward = REWARD_POOL.find(r => r.id === rewardId);
        if (reward && reward.reward_type === 'avatar') {
          unlockedAvatarIds.push(reward.reward_id);
        }
      }
    }
    
    // If no avatars unlocked, ensure at least the default archer is available
    if (unlockedAvatarIds.length === 0) {
      // This should only happen if initialization failed
      // Return the default avatar to prevent empty avatar list
      const defaultRewards = getDefaultRewards();
      const defaultAvatar = defaultRewards.find(r => r.reward_type === 'avatar');
      if (defaultAvatar) {
        unlockedAvatarIds.push(defaultAvatar.reward_id);
      }
    }
    
    return unlockedAvatarIds;
  } catch (error) {
    console.error('Error getting unlocked avatar IDs:', error);
    // Return default archer if there's an error
    return ['archer_male'];
  }
}

/**
 * Check if a specific theme is unlocked for a user
 */
export async function isThemeUnlocked(profileId: string, themeId: string): Promise<boolean> {
  // Default themes are always unlocked
  const defaultThemeIds = ['light-default', 'dark-default', 'modern-blue', 'nature-green', 'warm-orange'];
  if (defaultThemeIds.includes(themeId)) {
    return true;
  }
  
  try {
    const unlockedThemeIds = await getUnlockedThemeIds(profileId);
    return unlockedThemeIds.includes(themeId);
  } catch (error) {
    console.error('Error checking theme unlock status:', error);
    return false;
  }
}

/**
 * Check if a specific avatar is unlocked for a user
 */
export async function isAvatarUnlocked(profileId: string, avatarId: string): Promise<boolean> {
  try {
    const unlockedAvatarIds = await getUnlockedAvatarIds(profileId);
    return unlockedAvatarIds.includes(avatarId);
  } catch (error) {
    console.error('Error checking avatar unlock status:', error);
    return false;
  }
}

/**
 * Get the next reward level for a user to work towards
 */
export function getNextRewardLevel(currentLevel: number): number | null {
  const nextRewardLevel = Math.ceil((currentLevel + 1) / 5) * 5;
  return nextRewardLevel <= 100 ? nextRewardLevel : null;
}

/**
 * Get progress towards next reward level
 */
export function getRewardLevelProgress(currentLevel: number) {
  const nextRewardLevel = getNextRewardLevel(currentLevel);
  
  if (!nextRewardLevel) {
    return {
      nextRewardLevel: null,
      levelsRemaining: 0,
      canUnlockNewTier: false,
      nextTierLevel: null,
    };
  }
  
  const levelsRemaining = nextRewardLevel - currentLevel;
  
  // Check if they'll unlock a new tier at the next milestone
  let canUnlockNewTier = false;
  let nextTierLevel = null;
  
  if (currentLevel < 30 && nextRewardLevel >= 30) {
    canUnlockNewTier = true;
    nextTierLevel = 30;
  } else if (currentLevel < 60 && nextRewardLevel >= 60) {
    canUnlockNewTier = true;
    nextTierLevel = 60;
  }
  
  return {
    nextRewardLevel,
    levelsRemaining,
    canUnlockNewTier,
    nextTierLevel,
  };
}