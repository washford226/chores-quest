/**
 * Achievement Engine
 * 
 * Core logic for checking achievement progress and unlocking achievements
 */

import { supabase } from '../supabase';
import {
  Achievement,
  AchievementCheck,
  AchievementContext,
  AchievementProgress,
  AchievementRequirement,
  AchievementUnlock,
  UserAchievement
} from './types';

export class AchievementEngine {
  /**
   * Main function to check achievements for a user
   */
  static async checkAchievements(check: AchievementCheck): Promise<AchievementUnlock[]> {
    try {
      // Get relevant achievements to check based on trigger
      const achievements = await this.getRelevantAchievements(check.trigger);
      
      const unlocks: AchievementUnlock[] = [];
      
      for (const achievement of achievements) {
        // Skip if user already has this achievement
        const hasAchievement = await this.userHasAchievement(check.user_id, achievement.id);
        if (hasAchievement) continue;
        
        // Check if achievement requirements are met
        const progressResult = await this.checkAchievementRequirement(
          achievement, 
          check.user_id, 
          check.context
        );
        
        if (progressResult.unlocked && progressResult.progress) {
          // Create user achievement record
          const userAchievement = await this.unlockAchievement(
            check.user_id, 
            achievement, 
            progressResult.progress
          );
          
          if (userAchievement) {
            unlocks.push({
              achievement,
              user_achievement: userAchievement,
              progress: progressResult.progress,
              is_new: true
            });
          }
        } else if (progressResult.progress) {
          // Update progress if not unlocked but progress was made
          await this.updateProgress(progressResult.progress);
        }
      }
      
      return unlocks;
    } catch (error) {
      console.error('Error checking achievements:', error);
      return [];
    }
  }
  
  /**
   * Get achievements that should be checked for a specific trigger
   */
  private static async getRelevantAchievements(trigger: string): Promise<Achievement[]> {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .eq('trigger', trigger);
    
    if (error) {
      console.error('Error fetching achievements:', error);
      return [];
    }
    
    return data || [];
  }
  
  /**
   * Check if user already has an achievement
   */
  private static async userHasAchievement(userId: string, achievementId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('user_achievements')
      .select('id')
      .eq('user_id', userId)
      .eq('achievement_id', achievementId)
      .single();
    
    return !error && !!data;
  }
  
  /**
   * Check if achievement requirements are met and return progress
   */
  private static async checkAchievementRequirement(
    achievement: Achievement, 
    userId: string, 
    context: AchievementContext
  ): Promise<{ unlocked: boolean; progress: AchievementProgress | null }> {
    
    // Get or create progress record
    let progress = await this.getOrCreateProgress(userId, achievement);
    const requirements = achievement.requirements;
    
    // Check different requirement types
    const isUnlocked = await this.evaluateRequirements(requirements, userId, context, progress);
    
    if (isUnlocked) {
      progress.completed = true;
      progress.current_progress = progress.target_progress;
    }
    
    return { unlocked: isUnlocked, progress };
  }
  
  /**
   * Evaluate achievement requirements
   */
  private static async evaluateRequirements(
    requirements: AchievementRequirement,
    userId: string,
    context: AchievementContext,
    progress: AchievementProgress
  ): Promise<boolean> {
    
    // Chore completion requirements
    if (requirements.chores_completed) {
      const choreCount = await this.getUserChoreCount(userId, requirements);
      progress.current_progress = choreCount;
      progress.target_progress = requirements.chores_completed;
      
      if (choreCount >= requirements.chores_completed) {
        return true;
      }
    }
    
    // XP requirements
    if (requirements.total_xp) {
      const userXP = await this.getUserTotalXP(userId);
      progress.current_progress = userXP;
      progress.target_progress = requirements.total_xp;
      
      if (userXP >= requirements.total_xp) {
        return true;
      }
    }
    
    // Level requirements
    if (requirements.level_reached && context.new_level) {
      progress.current_progress = context.new_level;
      progress.target_progress = requirements.level_reached;
      
      if (context.new_level >= requirements.level_reached) {
        return true;
      }
    }
    
    // Streak requirements
    if (requirements.streak_days && requirements.consecutive) {
      const streakData = await this.getUserStreakData(userId);
      progress.streak_count = streakData.current_streak;
      progress.current_progress = streakData.current_streak;
      progress.target_progress = requirements.streak_days;
      
      if (streakData.current_streak >= requirements.streak_days) {
        return true;
      }
    }
    
    // Collaboration requirements
    if (requirements.collaboration && context.chore_id) {
      const isGroupChore = await this.isGroupChore(context.chore_id);
      if (isGroupChore) {
        progress.current_progress = (progress.current_progress || 0) + 1;
        progress.target_progress = requirements.chores_completed || 1;
        
        if (progress.current_progress >= progress.target_progress) {
          return true;
        }
      }
    }
    
    // Perfect week requirements
    if (requirements.perfect_week && requirements.timeframe === 'weekly') {
      const isPerfectWeek = await this.checkPerfectWeek(userId);
      if (isPerfectWeek) {
        return true;
      }
    }
    
    // Daily timeframe requirements
    if (requirements.timeframe === 'daily' && requirements.chores_completed) {
      const dailyCount = await this.getUserDailyChoreCount(userId);
      progress.current_progress = dailyCount;
      progress.target_progress = requirements.chores_completed;
      
      if (dailyCount >= requirements.chores_completed) {
        return true;
      }
    }
    
    // Custom conditions (for special achievements)
    if (requirements.custom_condition) {
      try {
        const customReq = JSON.parse(requirements.custom_condition);
        const customResult = await this.evaluateCustomCondition(customReq, userId, context);
        if (customResult.unlocked) {
          progress.current_progress = customResult.progress;
          progress.target_progress = customResult.target;
          return true;
        }
      } catch (error) {
        console.error('Error evaluating custom condition:', error);
      }
    }
    
    return false;
  }
  
  /**
   * Get or create achievement progress record
   */
  private static async getOrCreateProgress(userId: string, achievement: Achievement): Promise<AchievementProgress> {
    // Try to get existing progress
    const { data: existing, error } = await supabase
      .from('achievement_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('achievement_id', achievement.id)
      .single();
    
    if (!error && existing) {
      return existing;
    }
    
    // Create new progress record
    const newProgress: Partial<AchievementProgress> = {
      user_id: userId,
      achievement_id: achievement.id,
      current_progress: 0,
      target_progress: this.getTargetProgress(achievement.requirements),
      completed: false,
      progress_data: {}
    };
    
    const { data: created, error: createError } = await supabase
      .from('achievement_progress')
      .insert(newProgress)
      .select()
      .single();
    
    if (createError) {
      throw new Error(`Failed to create progress: ${createError.message}`);
    }
    
    return created;
  }
  
  /**
   * Determine target progress from requirements
   */
  private static getTargetProgress(requirements: AchievementRequirement): number {
    if (requirements.chores_completed) return requirements.chores_completed;
    if (requirements.total_xp) return requirements.total_xp;
    if (requirements.level_reached) return requirements.level_reached;
    if (requirements.streak_days) return requirements.streak_days;
    return 1; // Default for milestone achievements
  }
  
  /**
   * Unlock achievement for user
   */
  private static async unlockAchievement(
    userId: string, 
    achievement: Achievement, 
    progress: AchievementProgress
  ): Promise<UserAchievement | null> {
    try {
      const userAchievement: Partial<UserAchievement> = {
        user_id: userId,
        achievement_id: achievement.id,
        progress_at_unlock: progress,
        notified: false,
        featured: achievement.rarity === 'epic' || achievement.rarity === 'legendary'
      };
      
      const { data, error } = await supabase
        .from('user_achievements')
        .insert(userAchievement)
        .select()
        .single();
      
      if (error) {
        console.error('Error unlocking achievement:', error);
        return null;
      }
      
      // Mark progress as completed
      await this.updateProgress({ ...progress, completed: true });
      
      return data;
    } catch (error) {
      console.error('Error in unlockAchievement:', error);
      return null;
    }
  }
  
  /**
   * Update achievement progress
   */
  private static async updateProgress(progress: AchievementProgress): Promise<void> {
    const { error } = await supabase
      .from('achievement_progress')
      .update({
        current_progress: progress.current_progress,
        completed: progress.completed,
        streak_count: progress.streak_count,
        last_activity: new Date().toISOString(),
        progress_data: progress.progress_data
      })
      .eq('id', progress.id);
    
    if (error) {
      console.error('Error updating progress:', error);
    }
  }
  
  // ===== HELPER FUNCTIONS =====
  
  private static async getUserChoreCount(userId: string, requirements: AchievementRequirement): Promise<number> {
    let query = supabase
      .from('chore_instances')
      .select('id', { count: 'exact', head: true })
      .eq('completed_by', userId)
      .eq('status', 'completed');
    
    // Add timeframe filter if specified
    if (requirements.timeframe === 'daily') {
      const today = new Date().toISOString().split('T')[0];
      query = query.gte('updated_at', `${today}T00:00:00.000Z`)
                  .lt('updated_at', `${today}T23:59:59.999Z`);
    }
    
    // Add collaboration filter if specified
    if (requirements.collaboration) {
      // This would need to join with chores table to check assigned_users length
      // For now, simplified implementation
    }
    
    const { count, error } = await query;
    
    if (error) {
      console.error('Error getting chore count:', error);
      return 0;
    }
    
    return count || 0;
  }
  
  private static async getUserTotalXP(userId: string): Promise<number> {
    const { data, error } = await supabase
      .from('profiles')
      .select('total_xp')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('Error getting user XP:', error);
      return 0;
    }
    
    return data?.total_xp || 0;
  }
  
  private static async getUserStreakData(userId: string): Promise<{ current_streak: number; longest_streak: number }> {
    // This would need to implement streak calculation logic
    // For now, returning dummy data
    return { current_streak: 0, longest_streak: 0 };
  }
  
  private static async isGroupChore(choreId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('chores')
      .select('assigned_users')
      .eq('id', choreId)
      .single();
    
    if (error) return false;
    
    const assignedUsers = data?.assigned_users || [];
    return Array.isArray(assignedUsers) && assignedUsers.length > 1;
  }
  
  private static async checkPerfectWeek(userId: string): Promise<boolean> {
    // Implementation for checking if user completed all assigned chores this week
    // This would need more complex logic to check against assigned chores
    return false;
  }
  
  private static async getUserDailyChoreCount(userId: string): Promise<number> {
    const today = new Date().toISOString().split('T')[0];
    
    const { count, error } = await supabase
      .from('chore_instances')
      .select('id', { count: 'exact', head: true })
      .eq('completed_by', userId)
      .eq('status', 'completed')
      .gte('updated_at', `${today}T00:00:00.000Z`)
      .lt('updated_at', `${today}T23:59:59.999Z`);
    
    return count || 0;
  }
  
  private static async evaluateCustomCondition(
    condition: any, 
    userId: string, 
    context: AchievementContext
  ): Promise<{ unlocked: boolean; progress: number; target: number }> {
    
    // Time-based conditions
    if (condition.time_before || condition.time_after) {
      const now = new Date();
      const currentTime = now.getHours() * 100 + now.getMinutes(); // HHMM format
      
      if (condition.time_before) {
        const beforeTime = parseInt(condition.time_before.replace(':', ''));
        if (currentTime < beforeTime) {
          return { unlocked: true, progress: 1, target: 1 };
        }
      }
      
      if (condition.time_after) {
        const afterTime = parseInt(condition.time_after.replace(':', ''));
        if (currentTime > afterTime) {
          return { unlocked: true, progress: 1, target: 1 };
        }
      }
    }
    
    // Weekend condition
    if (condition.weekend_both_days) {
      // This would need to check if user completed chores on both Saturday and Sunday
      // Implementation depends on how you track weekend activity
    }
    
    // Achievement count condition
    if (condition.achievements_unlocked) {
      const { count } = await supabase
        .from('user_achievements')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);
      
      const achievementCount = count || 0;
      return {
        unlocked: achievementCount >= condition.achievements_unlocked,
        progress: achievementCount,
        target: condition.achievements_unlocked
      };
    }
    
    // Achievement points condition
    if (condition.achievement_points) {
      // This would need to join user_achievements with achievements to sum points
      // For now, simplified implementation
      return { unlocked: false, progress: 0, target: condition.achievement_points };
    }
    
    return { unlocked: false, progress: 0, target: 1 };
  }
}