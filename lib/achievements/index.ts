/**
 * Achievement System
 * 
 * Central export file for the achievement system
 */

// Core types
export type {
    Achievement,
    AchievementCategory, AchievementCheck,
    AchievementContext, AchievementProgress, AchievementRequirement, AchievementStats, AchievementTemplate, AchievementTrigger, AchievementType, AchievementUnlock, UserAchievement
} from './types';

// Core engine
export { AchievementEngine } from './engine';

// Data layer
export {
    useAchievementLeaderboard, useAchievementProgress, useAchievements, useAchievementStats, useCheckAchievements, useCreateAchievement, useMarkAchievementNotified,
    useToggleFeaturedAchievement, useUserAchievements
} from './queries';
// Templates
export { ACHIEVEMENT_TEMPLATES } from './templates';

// Integration helpers
export {
    checkAchievementsOnChoreComplete,
    checkAchievementsOnStreakUpdate,
    checkWeeklyAchievements, initializeUserAchievements
} from './integration';

// UI Components
export { AchievementCard } from '../../components/achievements/AchievementCard';
export { AchievementList } from '../../components/achievements/AchievementList';
export {
    AchievementNotificationProvider,
    useAchievementNotifications
} from '../../components/achievements/AchievementNotificationProvider';
export { AchievementUnlockModal } from '../../components/achievements/AchievementUnlockModal';
