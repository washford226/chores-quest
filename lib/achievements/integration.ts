/**
 * Achievement Integration with Chore System
 * 
 * This file contains the integration points between the achievement system
 * and the existing chore completion flow.
 */

import { AchievementEngine } from './engine';
import type { AchievementCheck } from './types';

/**
 * Initialize achievement system for a new user
 * This should be called when a user first joins or when achievement system is enabled
 */
export async function initializeUserAchievements(userId: string): Promise<void> {
  try {
    console.log(`🎯 Initializing achievements for user ${userId}`);

    // Check for any achievements that should be automatically unlocked
    // This includes achievements based on existing user data
    const initialCheck: AchievementCheck = {
      user_id: userId,
      trigger: 'manual_check',
      context: {
        date: new Date().toISOString()
      }
    };

    const unlocks = await AchievementEngine.checkAchievements(initialCheck);
    
    if (unlocks.length > 0) {
      console.log(`🏆 User ${userId} unlocked ${unlocks.length} initial achievements`);
    }

  } catch (error) {
    console.error('Failed to initialize user achievements:', error);
    // Don't throw - this shouldn't break user registration
  }
}

/**
 * Check achievements after a chore is completed
 * This should be called from the chore completion mutation
 */
export async function checkAchievementsOnChoreComplete(params: {
  userId: string;
  choreId: string;
  pointsEarned: number;
  oldLevel?: number;
  newLevel?: number;
  oldXp?: number;
  newXp?: number;
}): Promise<void> {
  try {
    const { userId, choreId, pointsEarned, oldLevel, newLevel, oldXp, newXp } = params;
    
    console.log(`🎯 Checking achievements for chore completion: ${choreId}`);

    // Check chore completion achievements
    const choreCheck: AchievementCheck = {
      user_id: userId,
      trigger: 'chore_complete',
      context: {
        chore_id: choreId,
        chore_points: pointsEarned,
        completion_date: new Date().toISOString(),
        old_level: oldLevel,
        new_level: newLevel,
        old_xp: oldXp,
        new_xp: newXp
      }
    };

    const choreUnlocks = await AchievementEngine.checkAchievements(choreCheck);
    
    // If user leveled up, also check level-based achievements
    if (newLevel && oldLevel && newLevel > oldLevel) {
      console.log(`📈 User leveled up ${oldLevel} → ${newLevel}, checking level achievements`);
      
      const levelCheck: AchievementCheck = {
        user_id: userId,
        trigger: 'level_up',
        context: {
          old_level: oldLevel,
          new_level: newLevel,
          old_xp: oldXp,
          new_xp: newXp
        }
      };

      const levelUnlocks = await AchievementEngine.checkAchievements(levelCheck);
      
      if (levelUnlocks.length > 0) {
        console.log(`🏆 User unlocked ${levelUnlocks.length} level-based achievements`);
      }
    }

    if (choreUnlocks.length > 0) {
      console.log(`🏆 User unlocked ${choreUnlocks.length} chore-based achievements`);
    }

  } catch (error) {
    console.error('Failed to check achievements on chore complete:', error);
    // Don't throw - this shouldn't break chore completion
  }
}

/**
 * Check streak-based achievements
 * This should be called when streak counts are updated
 */
export async function checkAchievementsOnStreakUpdate(params: {
  userId: string;
  streakType: 'daily' | 'weekly';
  streakCount: number;
}): Promise<void> {
  try {
    const { userId, streakType, streakCount } = params;
    
    console.log(`🔥 Checking streak achievements: ${streakType} streak of ${streakCount}`);

    const streakCheck: AchievementCheck = {
      user_id: userId,
      trigger: 'streak_update',
      context: {
        streak_type: streakType,
        streak_count: streakCount,
        date: new Date().toISOString()
      }
    };

    const unlocks = await AchievementEngine.checkAchievements(streakCheck);
    
    if (unlocks.length > 0) {
      console.log(`🏆 User unlocked ${unlocks.length} streak-based achievements`);
    }

  } catch (error) {
    console.error('Failed to check achievements on streak update:', error);
  }
}

/**
 * Weekly achievement check
 * This should be called at the end of each week to check weekly achievements
 */
export async function checkWeeklyAchievements(userId: string): Promise<void> {
  try {
    console.log(`📅 Running weekly achievement check for user ${userId}`);

    const weeklyCheck: AchievementCheck = {
      user_id: userId,
      trigger: 'weekly_summary',
      context: {
        date: new Date().toISOString()
      }
    };

    const unlocks = await AchievementEngine.checkAchievements(weeklyCheck);
    
    if (unlocks.length > 0) {
      console.log(`🏆 User unlocked ${unlocks.length} weekly achievements`);
    }

  } catch (error) {
    console.error('Failed to check weekly achievements:', error);
  }
}