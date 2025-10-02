/**
 * Achievement Templates
 * 
 * Predefined achievements that can be easily added to the system
 */

import { AchievementTemplate } from './types';

export const ACHIEVEMENT_TEMPLATES: AchievementTemplate[] = [
  // ===== FIRST STEPS CATEGORY =====
  {
    title: 'First Steps',
    description: 'Complete your very first chore',
    category: 'first_steps',
    type: 'milestone',
    trigger: 'chore_complete',
    icon: '🎯',
    color: '#4CAF50',
    rarity: 'common',
    requirements: { chores_completed: 1 },
    points: 10
  },
  {
    title: 'Getting Started',
    description: 'Complete 5 chores',
    category: 'first_steps',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '🌱',
    color: '#4CAF50',
    rarity: 'common',
    requirements: { chores_completed: 5 },
    points: 25
  },
  {
    title: 'Level Up!',
    description: 'Reach level 2',
    category: 'first_steps',
    type: 'milestone',
    trigger: 'level_up',
    icon: '⬆️',
    color: '#2196F3',
    rarity: 'common',
    requirements: { level_reached: 2 },
    points: 20
  },

  // ===== COMPLETION CATEGORY =====
  {
    title: 'Hard Worker',
    description: 'Complete 25 chores',
    category: 'completion',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '💪',
    color: '#FF9800',
    rarity: 'common',
    requirements: { chores_completed: 25 },
    points: 50
  },
  {
    title: 'Dedicated',
    description: 'Complete 50 chores',
    category: 'completion',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '🎖️',
    color: '#FF9800',
    rarity: 'rare',
    requirements: { chores_completed: 50 },
    points: 100
  },
  {
    title: 'Centurion',
    description: 'Complete 100 chores',
    category: 'completion',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '💯',
    color: '#FF5722',
    rarity: 'rare',
    requirements: { chores_completed: 100 },
    points: 200
  },
  {
    title: 'Legendary Worker',
    description: 'Complete 500 chores',
    category: 'completion',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '👑',
    color: '#9C27B0',
    rarity: 'epic',
    requirements: { chores_completed: 500 },
    points: 500
  },
  {
    title: 'Master of Chores',
    description: 'Complete 1000 chores',
    category: 'completion',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '🏆',
    color: '#FFD700',
    rarity: 'legendary',
    requirements: { chores_completed: 1000 },
    points: 1000
  },

  // ===== EXPERIENCE CATEGORY =====
  {
    title: 'Rising Star',
    description: 'Reach level 5',
    category: 'experience',
    type: 'milestone',
    trigger: 'level_up',
    icon: '⭐',
    color: '#2196F3',
    rarity: 'common',
    requirements: { level_reached: 5 },
    points: 50
  },
  {
    title: 'Experienced',
    description: 'Reach level 10',
    category: 'experience',
    type: 'milestone',
    trigger: 'level_up',
    icon: '🌟',
    color: '#2196F3',
    rarity: 'rare',
    requirements: { level_reached: 10 },
    points: 100
  },
  {
    title: 'Expert',
    description: 'Reach level 20',
    category: 'experience',
    type: 'milestone',
    trigger: 'level_up',
    icon: '✨',
    color: '#673AB7',
    rarity: 'epic',
    requirements: { level_reached: 20 },
    points: 200
  },
  {
    title: 'XP Collector',
    description: 'Earn 1000 total XP',
    category: 'experience',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '💎',
    color: '#3F51B5',
    rarity: 'rare',
    requirements: { total_xp: 1000 },
    points: 150
  },
  {
    title: 'XP Master',
    description: 'Earn 5000 total XP',
    category: 'experience',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '💠',
    color: '#3F51B5',
    rarity: 'epic',
    requirements: { total_xp: 5000 },
    points: 300
  },

  // ===== CONSISTENCY CATEGORY =====
  {
    title: 'Consistent',
    description: 'Complete chores for 3 days in a row',
    category: 'consistency',
    type: 'streak',
    trigger: 'streak_update',
    icon: '🔥',
    color: '#FF5722',
    rarity: 'common',
    requirements: { streak_days: 3, consecutive: true },
    points: 30
  },
  {
    title: 'Week Warrior',
    description: 'Complete chores for 7 days in a row',
    category: 'consistency',
    type: 'streak',
    trigger: 'streak_update',
    icon: '🔥',
    color: '#FF5722',
    rarity: 'rare',
    requirements: { streak_days: 7, consecutive: true },
    points: 70
  },
  {
    title: 'Unstoppable',
    description: 'Complete chores for 30 days in a row',
    category: 'consistency',
    type: 'streak',
    trigger: 'streak_update',
    icon: '🔥',
    color: '#D32F2F',
    rarity: 'epic',
    requirements: { streak_days: 30, consecutive: true },
    points: 300
  },
  {
    title: 'Perfect Week',
    description: 'Complete all assigned chores in a week',
    category: 'consistency',
    type: 'special',
    trigger: 'weekly_summary',
    icon: '✅',
    color: '#4CAF50',
    rarity: 'rare',
    requirements: { perfect_week: true, timeframe: 'weekly' },
    points: 100
  },

  // ===== SOCIAL CATEGORY =====
  {
    title: 'Team Player',
    description: 'Complete a group chore',
    category: 'social',
    type: 'milestone',
    trigger: 'chore_complete',
    icon: '🤝',
    color: '#607D8B',
    rarity: 'common',
    requirements: { collaboration: true },
    points: 25
  },
  {
    title: 'Collaborator',
    description: 'Complete 10 group chores',
    category: 'social',
    type: 'progress',
    trigger: 'chore_complete',
    icon: '👥',
    color: '#607D8B',
    rarity: 'rare',
    requirements: { chores_completed: 10, collaboration: true },
    points: 100
  },

  // ===== SPECIAL CATEGORY =====
  {
    title: 'Early Bird',
    description: 'Complete a chore before 8 AM',
    category: 'special',
    type: 'special',
    trigger: 'chore_complete',
    icon: '🌅',
    color: '#FFC107',
    rarity: 'rare',
    requirements: { custom_condition: '{"time_before": "08:00"}' },
    points: 50,
    hidden: true
  },
  {
    title: 'Night Owl',
    description: 'Complete a chore after 10 PM',
    category: 'special',
    type: 'special',
    trigger: 'chore_complete',
    icon: '🦉',
    color: '#673AB7',
    rarity: 'rare',
    requirements: { custom_condition: '{"time_after": "22:00"}' },
    points: 50,
    hidden: true
  },
  {
    title: 'Speed Demon',
    description: 'Complete 5 chores in one day',
    category: 'special',
    type: 'special',
    trigger: 'chore_complete',
    icon: '⚡',
    color: '#FF9800',
    rarity: 'epic',
    requirements: { chores_completed: 5, timeframe: 'daily' },
    points: 150
  },
  {
    title: 'Weekend Warrior',
    description: 'Complete chores on both Saturday and Sunday',
    category: 'special',
    type: 'special',
    trigger: 'weekly_summary',
    icon: '🏖️',
    color: '#00BCD4',
    rarity: 'rare',
    requirements: { custom_condition: '{"weekend_both_days": true}' },
    points: 75
  },

  // ===== MASTERY CATEGORY =====
  {
    title: 'Chore Master',
    description: 'Reach level 25',
    category: 'mastery',
    type: 'milestone',
    trigger: 'level_up',
    icon: '🎓',
    color: '#FFD700',
    rarity: 'legendary',
    requirements: { level_reached: 25 },
    points: 500
  },
  {
    title: 'Achievement Hunter',
    description: 'Unlock 10 achievements',
    category: 'mastery',
    type: 'progress',
    trigger: 'manual_check',
    icon: '🏅',
    color: '#FF6F00',
    rarity: 'epic',
    requirements: { custom_condition: '{"achievements_unlocked": 10}' },
    points: 200,
    hidden: true
  },
  {
    title: 'Point Collector',
    description: 'Earn 1000 achievement points',
    category: 'mastery',
    type: 'progress',
    trigger: 'manual_check',
    icon: '💰',
    color: '#4CAF50',
    rarity: 'epic',
    requirements: { custom_condition: '{"achievement_points": 1000}' },
    points: 300
  }
];

// Helper function to get achievements by category
export const getAchievementsByCategory = (category: string) => {
  return ACHIEVEMENT_TEMPLATES.filter(achievement => achievement.category === category);
};

// Helper function to get achievements by rarity
export const getAchievementsByRarity = (rarity: string) => {
  return ACHIEVEMENT_TEMPLATES.filter(achievement => achievement.rarity === rarity);
};

// Helper function to get achievements by type
export const getAchievementsByType = (type: string) => {
  return ACHIEVEMENT_TEMPLATES.filter(achievement => achievement.type === type);
};

// Achievement point values by rarity
export const RARITY_POINT_MULTIPLIERS = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 5
};

// Default colors by rarity
export const RARITY_COLORS = {
  common: '#4CAF50',    // Green
  rare: '#2196F3',      // Blue  
  epic: '#9C27B0',      // Purple
  legendary: '#FFD700'  // Gold
};