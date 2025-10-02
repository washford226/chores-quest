/**
 * Achievement System Types
 * 
 * Defines the TypeScript interfaces and types for the achievement system
 */

export type AchievementType = 'milestone' | 'progress' | 'streak' | 'special';

export type AchievementCategory = 
  | 'first_steps'    // First-time achievements
  | 'completion'     // Chore completion milestones
  | 'experience'     // XP and level achievements
  | 'consistency'    // Streak and habit achievements
  | 'social'         // Team and collaboration achievements
  | 'special'        // Special occasion achievements
  | 'mastery';       // Advanced achievements

export type AchievementTrigger = 
  | 'chore_complete'     // Triggered when a chore is completed
  | 'level_up'           // Triggered when user levels up
  | 'streak_update'      // Triggered when streak is updated
  | 'weekly_summary'     // Triggered at end of week
  | 'manual_check';      // Manually triggered check

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  type: AchievementType;
  trigger: AchievementTrigger;
  
  // Visual properties
  icon: string;           // Emoji or icon name
  color: string;          // Hex color for achievement
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  
  // Requirements
  requirements: AchievementRequirement;
  
  // Metadata
  points: number;         // Achievement points awarded
  hidden: boolean;        // Whether achievement is visible before unlock
  created_at: string;
  updated_at: string;
  household_id?: string;  // Null for global achievements
}

export interface AchievementRequirement {
  // Core conditions
  chores_completed?: number;
  total_xp?: number;
  level_reached?: number;
  streak_days?: number;
  
  // Time-based conditions
  timeframe?: 'daily' | 'weekly' | 'monthly' | 'all_time';
  consecutive?: boolean;
  
  // Special conditions
  perfect_week?: boolean;      // Complete all assigned chores in a week
  chore_types?: string[];      // Specific chore types
  collaboration?: boolean;     // Must involve multiple users
  
  // Advanced conditions
  custom_condition?: string;   // JSON condition for complex requirements
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  progress_at_unlock?: AchievementProgress;
  
  // Metadata
  notified: boolean;      // Whether user has been notified
  featured: boolean;      // Whether to feature on profile
}

export interface AchievementProgress {
  id: string;
  user_id: string;
  achievement_id: string;
  
  // Progress tracking
  current_progress: number;
  target_progress: number;
  progress_data?: Record<string, any>; // JSON data for complex progress
  
  // Status
  completed: boolean;
  last_updated: string;
  
  // Streak tracking
  streak_count?: number;
  streak_start?: string;
  last_activity?: string;
}

export interface AchievementCheck {
  user_id: string;
  trigger: AchievementTrigger;
  context: AchievementContext;
}

export interface AchievementContext {
  // Chore completion context
  chore_id?: string;
  chore_points?: number;
  chore_type?: string;
  completion_date?: string;
  
  // Level/XP context
  old_level?: number;
  new_level?: number;
  old_xp?: number;
  new_xp?: number;
  
  // Streak context
  streak_type?: 'daily' | 'weekly';
  streak_count?: number;
  
  // General context
  date?: string;
  additional_data?: Record<string, any>;
}

export interface AchievementUnlock {
  achievement: Achievement;
  user_achievement: UserAchievement;
  progress: AchievementProgress;
  is_new: boolean;
}

// Achievement template for easy creation
export interface AchievementTemplate {
  title: string;
  description: string;
  category: AchievementCategory;
  type: AchievementType;
  trigger: AchievementTrigger;
  icon: string;
  color: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  requirements: AchievementRequirement;
  points: number;
  hidden?: boolean;
}

// Achievement statistics
export interface AchievementStats {
  total_achievements: number;
  unlocked_achievements: number;
  total_points: number;
  completion_percentage: number;
  recent_unlocks: UserAchievement[];
  featured_achievements: Achievement[];
  rarity_breakdown: Record<string, number>;
}