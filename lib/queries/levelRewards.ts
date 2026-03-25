import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';

// Legacy types for the old level rewards system (deprecated)
interface LevelReward {
  id: string;
  reward_type: 'theme' | 'avatar';
  reward_id: string;
  name: string;
  description?: string;
  unlock_level: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

interface UserLevelUnlock {
  id: string;
  profile_id: string;
  level_reward_id: string;
  unlocked_at_level: number;
  unlocked_at: string;
}

// Get all level rewards
export const useLevelRewards = () => {
  return useQuery({
    queryKey: ['level-rewards'],
    queryFn: async (): Promise<LevelReward[]> => {
      const { data, error } = await supabase
        .from('level_rewards')
        .select('*')
        .order('unlock_level', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    staleTime: 10 * 60 * 1000, // 10 minutes - rewards don't change often
  });
};

// Get user's unlocked level rewards
export const useUserLevelUnlocks = (profileId?: string) => {
  return useQuery({
    queryKey: ['user-level-unlocks', profileId],
    queryFn: async (): Promise<UserLevelUnlock[]> => {
      if (!profileId) return [];
      
      const { data, error } = await supabase
        .from('user_level_unlocks')
        .select(`
          *,
          level_reward:level_reward_id (
            id,
            unlock_level,
            reward_type,
            reward_id,
            name,
            description,
            rarity
          )
        `)
        .eq('profile_id', profileId)
        .order('unlocked_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!profileId,
  });
};

// Get rewards for a specific level
export const useLevelRewardsForLevel = (level: number) => {
  return useQuery({
    queryKey: ['level-rewards-for-level', level],
    queryFn: async (): Promise<LevelReward[]> => {
      const { data, error } = await supabase
        .from('level_rewards')
        .select('*')
        .eq('unlock_level', level)
        .order('reward_type', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    enabled: level > 0,
  });
};

// Check if user has unlocked a specific reward
export const useIsRewardUnlocked = (profileId?: string, rewardId?: string) => {
  return useQuery({
    queryKey: ['is-reward-unlocked', profileId, rewardId],
    queryFn: async (): Promise<boolean> => {
      if (!profileId || !rewardId) return false;
      
      const { data, error } = await supabase
        .from('user_level_unlocks')
        .select('id')
        .eq('profile_id', profileId)
        .eq('level_reward_id', rewardId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows returned
      return !!data;
    },
    enabled: !!(profileId && rewardId),
  });
};

// Get unlocked rewards by type for a user
export const useUnlockedRewardsByType = (profileId?: string, rewardType?: 'theme' | 'avatar') => {
  return useQuery({
    queryKey: ['unlocked-rewards-by-type', profileId, rewardType],
    queryFn: async (): Promise<UserLevelUnlock[]> => {
      if (!profileId || !rewardType) return [];
      
      const { data, error } = await supabase
        .from('user_level_unlocks')
        .select(`
          *,
          level_reward:level_reward_id (
            id,
            unlock_level,
            reward_type,
            reward_id,
            name,
            description,
            rarity
          )
        `)
        .eq('profile_id', profileId)
        .eq('level_reward.reward_type', rewardType)
        .order('unlocked_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!(profileId && rewardType),
  });
};

// Mutation to unlock rewards for a user
export const useUnlockLevelRewards = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      profileId, 
      level, 
      rewardIds 
    }: { 
      profileId: string; 
      level: number; 
      rewardIds: string[] 
    }) => {
      // Prepare unlock records
      const unlockRecords = rewardIds.map(rewardId => ({
        profile_id: profileId,
        level_reward_id: rewardId,
        unlocked_at_level: level,
      }));
      
      // Insert unlocks (using upsert to handle duplicates gracefully)
      const { data, error } = await supabase
        .from('user_level_unlocks')
        .upsert(unlockRecords, { 
          onConflict: 'profile_id,level_reward_id',
          ignoreDuplicates: true 
        })
        .select(`
          *,
          level_reward:level_reward_id (
            id,
            unlock_level,
            reward_type,
            reward_id,
            name,
            description,
            rarity
          )
        `);
      
      if (error) throw error;
      return data || [];
    },
    onSuccess: (data, variables) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['user-level-unlocks', variables.profileId] });
      queryClient.invalidateQueries({ queryKey: ['unlocked-rewards-by-type', variables.profileId] });
      
      // Invalidate specific reward unlock checks
      data.forEach(unlock => {
        queryClient.invalidateQueries({ 
          queryKey: ['is-reward-unlocked', variables.profileId, unlock.level_reward_id] 
        });
      });
      
      console.log(`🎉 Unlocked ${data.length} rewards for level ${variables.level}!`);
    },
  });
};

// ========================================
// NEW REWARD POOL SYSTEM (Random Milestone Rewards)
// ========================================

// Get all available rewards from the reward pool
export const useRewardPool = () => {
  return useQuery({
    queryKey: ['reward-pool'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reward_pool')
        .select('*')
        .eq('is_active', true)
        .order('reward_type', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    staleTime: 10 * 60 * 1000, // 10 minutes - pool doesn't change often
  });
};

// Get user's unlocked rewards from the reward pool system
export const useUserRewardUnlocks = (profileId?: string) => {
  return useQuery({
    queryKey: ['user-reward-unlocks', profileId],
    queryFn: async () => {
      if (!profileId) return [];
      
      const { data, error } = await supabase
        .from('user_reward_unlocks')
        .select(`
          *,
          reward_pool:reward_pool_id (
            id,
            reward_type,
            reward_id,
            name,
            description,
            rarity,
            is_active,
            created_at
          )
        `)
        .eq('profile_id', profileId)
        .order('unlocked_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!profileId,
  });
};

// Get unlocked rewards by type from the new reward pool system
export const useUnlockedRewardPoolByType = (profileId?: string, rewardType?: 'theme' | 'avatar') => {
  return useQuery({
    queryKey: ['unlocked-reward-pool-by-type', profileId, rewardType],
    queryFn: async () => {
      if (!profileId || !rewardType) return [];
      
      const { data, error } = await supabase
        .from('user_reward_unlocks')
        .select(`
          *,
          reward_pool!inner(
            id,
            reward_type,
            reward_id,
            name,
            description,
            rarity,
            is_active,
            created_at
          )
        `)
        .eq('profile_id', profileId)
        .eq('reward_pool.reward_type', rewardType)
        .eq('reward_pool.is_active', true)
        .order('unlocked_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!(profileId && rewardType),
  });
};

// Helper hook to get all unlocked theme IDs for a user from the new reward pool system
export const useUnlockedThemeIds = (profileId?: string) => {
  const { data: unlocks = [] } = useUnlockedRewardPoolByType(profileId, 'theme');
  
  // Always include default themes that should be unlocked from start
  const defaultThemeIds = ['light-default', 'dark-default', 'modern-blue', 'nature-green', 'warm-orange'];
  
  const unlockedThemeIds = unlocks
    .map(unlock => unlock.reward_pool?.reward_id)
    .filter(Boolean) as string[];
  
  return [...defaultThemeIds, ...unlockedThemeIds];
};

// Helper hook to get all unlocked avatar IDs for a user from the new reward pool system
export const useUnlockedAvatarIds = (profileId?: string) => {
  const { data: unlocks = [] } = useUnlockedRewardPoolByType(profileId, 'avatar');
  
  // Always include default avatars that should be unlocked from start
  const defaultAvatarIds = ['warrior_male']; // Warrior is the default avatar
  
  const unlockedAvatarIds = unlocks
    .map(unlock => unlock.reward_pool?.reward_id)
    .filter(Boolean) as string[];
  
  return [...defaultAvatarIds, ...unlockedAvatarIds];
};

// Mutation to unlock rewards from the reward pool system
export const useUnlockRewardPool = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      profileId, 
      level, 
      rewardPoolId 
    }: { 
      profileId: string; 
      level: number; 
      rewardPoolId: string 
    }) => {
      // Insert unlock record (using upsert to handle duplicates gracefully)
      const { data, error } = await supabase
        .from('user_reward_unlocks')
        .upsert({
          profile_id: profileId,
          reward_pool_id: rewardPoolId,
          unlocked_at_level: level,
        }, { 
          onConflict: 'profile_id,reward_pool_id',
          ignoreDuplicates: true 
        })
        .select(`
          *,
          reward_pool:reward_pool_id (
            id,
            reward_type,
            reward_id,
            name,
            description,
            rarity,
            is_active,
            created_at
          )
        `)
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data, variables) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['user-reward-unlocks', variables.profileId] });
      queryClient.invalidateQueries({ queryKey: ['unlocked-reward-pool-by-type', variables.profileId] });
      
      console.log(`🎉 Unlocked reward from pool for level ${variables.level}!`, data);
    },
  });
};

// Get reward milestones (levels that have rewards)
export const useRewardMilestones = () => {
  return useQuery({
    queryKey: ['reward-milestones'],
    queryFn: async (): Promise<number[]> => {
      const { data, error } = await supabase
        .from('level_rewards')
        .select('unlock_level')
        .order('unlock_level', { ascending: true });
      
      if (error) throw error;
      
      // Get unique levels
      const levels = [...new Set(data.map(item => item.unlock_level))];
      return levels;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

// Check what rewards user would unlock at a specific level
export const usePendingRewardsForLevel = (profileId?: string, targetLevel?: number) => {
  const { data: allRewards = [] } = useLevelRewardsForLevel(targetLevel || 0);
  const { data: userUnlocks = [] } = useUserLevelUnlocks(profileId);
  
  // Filter out already unlocked rewards
  const unlockedRewardIds = new Set(userUnlocks.map(unlock => unlock.level_reward_id));
  const pendingRewards = allRewards.filter(reward => !unlockedRewardIds.has(reward.id));
  
  return pendingRewards;
};