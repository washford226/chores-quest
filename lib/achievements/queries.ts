/**
 * Achievement Queries
 * 
 * React Query hooks for achievements, progress, and unlocks
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { AchievementEngine } from './engine';
import {
    Achievement,
    AchievementCheck,
    AchievementProgress,
    AchievementStats,
    AchievementUnlock,
    UserAchievement
} from './types';

// ===== QUERY HOOKS =====

/**
 * Get all achievements for a household
 */
export const useAchievements = (householdId?: string) => {
  return useQuery({
    queryKey: ['achievements', householdId],
    queryFn: async (): Promise<Achievement[]> => {
      let query = supabase
        .from('achievements')
        .select('*')
        .order('category', { ascending: true })
        .order('points', { ascending: true });
      
      if (householdId) {
        query = query.or(`household_id.eq.${householdId},household_id.is.null`);
      } else {
        query = query.is('household_id', null);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Get user's unlocked achievements
 */
export const useUserAchievements = (userId?: string) => {
  return useQuery({
    queryKey: ['user-achievements', userId],
    queryFn: async (): Promise<UserAchievement[]> => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from('user_achievements')
        .select(`
          *,
          achievements:achievement_id (
            title,
            description,
            icon,
            color,
            rarity,
            points,
            category
          )
        `)
        .eq('user_id', userId)
        .order('unlocked_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

/**
 * Get user's achievement progress
 */
export const useAchievementProgress = (userId?: string) => {
  return useQuery({
    queryKey: ['achievement-progress', userId],
    queryFn: async (): Promise<AchievementProgress[]> => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from('achievement_progress')
        .select(`
          *,
          achievements:achievement_id (
            title,
            description,
            icon,
            color,
            rarity,
            points,
            category,
            hidden
          )
        `)
        .eq('user_id', userId)
        .eq('completed', false)
        .order('last_updated', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
};

/**
 * Get achievement statistics for a user
 */
export const useAchievementStats = (userId?: string) => {
  return useQuery({
    queryKey: ['achievement-stats', userId],
    queryFn: async (): Promise<AchievementStats> => {
      if (!userId) {
        return {
          total_achievements: 0,
          unlocked_achievements: 0,
          total_points: 0,
          completion_percentage: 0,
          recent_unlocks: [],
          featured_achievements: [],
          rarity_breakdown: {}
        };
      }
      
      // Get total achievements count
      const { count: totalCount } = await supabase
        .from('achievements')
        .select('id', { count: 'exact', head: true });
      
      // Get user's unlocked achievements with details
      const { data: userAchievements, error: userError } = await supabase
        .from('user_achievements')
        .select(`
          *,
          achievements:achievement_id (
            title,
            description,
            icon,
            color,
            rarity,
            points,
            category
          )
        `)
        .eq('user_id', userId)
        .order('unlocked_at', { ascending: false });
      
      if (userError) throw userError;
      
      const unlocked = userAchievements || [];
      const totalPoints = unlocked.reduce((sum, ua) => sum + (ua.achievements?.points || 0), 0);
      
      // Calculate rarity breakdown
      const rarityBreakdown = unlocked.reduce((acc, ua) => {
        const rarity = ua.achievements?.rarity || 'common';
        acc[rarity] = (acc[rarity] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      // Get featured achievements (recent epic/legendary unlocks)
      const { data: featuredData } = await supabase
        .from('achievements')
        .select('*')
        .in('rarity', ['epic', 'legendary'])
        .limit(3);
      
      return {
        total_achievements: totalCount || 0,
        unlocked_achievements: unlocked.length,
        total_points: totalPoints,
        completion_percentage: totalCount ? Math.round((unlocked.length / totalCount) * 100) : 0,
        recent_unlocks: unlocked.slice(0, 5),
        featured_achievements: featuredData || [],
        rarity_breakdown: rarityBreakdown
      };
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

/**
 * Get leaderboard of achievement points
 */
export const useAchievementLeaderboard = (householdId?: string) => {
  return useQuery({
    queryKey: ['achievement-leaderboard', householdId],
    queryFn: async () => {
      let query = supabase
        .rpc('get_achievement_leaderboard', { household_id_param: householdId });
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!householdId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// ===== MUTATION HOOKS =====

/**
 * Check achievements for a user
 */
export const useCheckAchievements = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (check: AchievementCheck): Promise<AchievementUnlock[]> => {
      return await AchievementEngine.checkAchievements(check);
    },
    onSuccess: (unlocks, variables) => {
      if (unlocks.length > 0) {
        // Invalidate relevant queries
        queryClient.invalidateQueries({ queryKey: ['user-achievements', variables.user_id] });
        queryClient.invalidateQueries({ queryKey: ['achievement-progress', variables.user_id] });
        queryClient.invalidateQueries({ queryKey: ['achievement-stats', variables.user_id] });
        
        // Optionally trigger notification
        unlocks.forEach(unlock => {
          console.log(`🏆 Achievement unlocked: ${unlock.achievement.title}`);
        });
      }
    },
    onError: (error) => {
      console.error('Error checking achievements:', error);
    }
  });
};

/**
 * Mark achievement notification as seen
 */
export const useMarkAchievementNotified = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userAchievementId }: { userAchievementId: string }) => {
      const { error } = await supabase
        .from('user_achievements')
        .update({ notified: true })
        .eq('id', userAchievementId);
      
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      // Update the cache to mark as notified
      queryClient.invalidateQueries({ queryKey: ['user-achievements'] });
    }
  });
};

/**
 * Toggle featured status of an achievement
 */
export const useToggleFeaturedAchievement = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      userAchievementId, 
      featured 
    }: { 
      userAchievementId: string; 
      featured: boolean; 
    }) => {
      const { error } = await supabase
        .from('user_achievements')
        .update({ featured })
        .eq('id', userAchievementId);
      
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user-achievements'] });
      queryClient.invalidateQueries({ queryKey: ['achievement-stats'] });
    }
  });
};

/**
 * Create a new achievement (admin only)
 */
export const useCreateAchievement = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (achievement: Omit<Achievement, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('achievements')
        .insert(achievement)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
    }
  });
};

// ===== HELPER FUNCTIONS =====

/**
 * Initialize achievements from templates
 */
export const initializeAchievements = async (templates: any[], householdId?: string) => {
  const achievements = templates.map(template => ({
    ...template,
    household_id: householdId || null,
    id: undefined, // Let database generate
    created_at: undefined,
    updated_at: undefined
  }));
  
  const { data, error } = await supabase
    .from('achievements')
    .upsert(achievements, { 
      onConflict: 'title,household_id',
      ignoreDuplicates: true 
    })
    .select();
  
  if (error) {
    console.error('Error initializing achievements:', error);
    throw error;
  }
  
  return data;
};

/**
 * Get achievements available to unlock (not yet earned by user)
 */
export const getAvailableAchievements = async (userId: string, householdId?: string): Promise<Achievement[]> => {
  // Get user's unlocked achievements
  const { data: userAchievements } = await supabase
    .from('user_achievements')
    .select('achievement_id')
    .eq('user_id', userId);
  
  const unlockedIds = userAchievements?.map(ua => ua.achievement_id) || [];
  
  // Get all achievements excluding unlocked ones
  let query = supabase
    .from('achievements')
    .select('*')
    .not('id', 'in', `(${unlockedIds.join(',')})`)
    .eq('hidden', false);
  
  if (householdId) {
    query = query.or(`household_id.eq.${householdId},household_id.is.null`);
  } else {
    query = query.is('household_id', null);
  }
  
  const { data, error } = await query;
  
  if (error) throw error;
  return data || [];
};