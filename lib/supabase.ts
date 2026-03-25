import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Database types for kid-friendly hybrid model
export interface Household {
  id: string;
  name: string;
  created_by: string; // Parent's Supabase auth user ID
  subscription_active: boolean;
  subscription_expires_at?: string;
  invite_code: string;
  parent_pin?: string; // PIN for parent mode access
  settings: Record<string, any>;
  created_at: string;
}

export interface Profile {
  id: string;
  household_id: string;
  auth_user_id?: string; // Only set for parents (links to Supabase auth)
  display_name: string;
  avatar_id?: string; // Avatar ID from AVATAR_OPTIONS
  avatar_emoji?: string; // Legacy field - remove after migration
  profile_type: 'parent' | 'kid';
  role: 'admin' | 'member'; // admin = household creator, member = regular
  pin_hash?: string; // Optional PIN hash for profile
  total_xp: number;
  created_at: string;
  updated_at: string;
}

export interface Chore {
  id: string;
  household_id: string;
  title: string;
  description?: string;
  point_value: number;
  active: boolean;
  created_by?: string; // Profile ID of creator
  created_at: string;
  // Daily recurrence settings
  daily_custom_days: boolean; // true if custom days selected
  daily_days?: number[]; // 0=Sunday, 1=Monday, etc.
  // Weekly recurrence settings  
  weekly_frequency: 'every' | 'every_other' | 'every_third' | 'custom'; // frequency type
  weekly_custom_weeks?: number[]; // [1,2,3,4] for weeks of month
  // Monthly recurrence settings
  monthly_timing: 'early' | 'mid' | 'late' | ''; // part of month
  monthly_day_type: 'specific' | 'weekday' | ''; // specific date or day of week
  monthly_day_value?: number; // day number or weekday (0=Sunday)
  assignment_strategy: 'smart' | 'single' | 'group' | 'all';
  chore_type: 'once' | 'daily' | 'weekly' | 'monthly';
  difficulty: number; // User-facing difficulty level (1-5): 1=Easy, 3=Medium, 5=Hard
  smart_assignment_weight?: number; // Algorithm weight for smart assignment (1-10): Lower = lighter workload impact
}

export interface Prize {
  id: string;
  household_id: string;
  title: string;
  description?: string;
  // Prize type and requirements
  prize_type: 'points' | 'completion';
  points_required?: number;
  completion_period?: 'week' | 'month' | 'custom';
  completion_custom_days?: number;
  // Target and scope
  target_scope: 'individual' | 'group';
  // Prize details
  prize_value?: number;
  prize_category: 'privilege' | 'monetary' | 'activity' | 'item' | 'other';
  // Availability
  active: boolean;
  max_redemptions_per_period?: number;
  cooldown_days: number;
  // Age restrictions
  min_age?: number;
  max_age?: number;
  // Metadata
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface PrizeRedemption {
  id: string;
  prize_id: string;
  household_id: string;
  redeemed_by: string;
  // Redemption details
  points_spent?: number;
  redemption_date: string;
  // Completion tracking
  completion_period_start?: string;
  completion_period_end?: string;
  chores_completed?: number;
  total_chores_assigned?: number;
  completion_percentage?: number;
  // Status and approval
  status: 'pending' | 'approved' | 'denied' | 'delivered';
  approved_by?: string;
  approved_at?: string;
  notes?: string;
  // Metadata
  created_at: string;
  updated_at: string;
}

export interface PrizeProgress {
  id: string;
  prize_id: string;
  household_id: string;
  profile_id?: string; // NULL for group prizes, specific profile for individual prizes
  points_accumulated: number;
  completion_period_start?: string; // For time-based prizes (e.g., this week)
  completion_period_end?: string;
  chores_completed_this_period: number;
  total_chores_assigned_this_period: number;
  is_completed: boolean;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ChoreInstance {
  id: string;
  chore_id: string;
  household_id: string;
  assigned_to: string; // Profile ID
  due_date: string; // timestamp with time zone
  status: 'pending' | 'completed' | 'overdue' | 'skipped';
  completed_by?: string; // Profile ID of who completed it
  created_at: string;
  updated_at: string;
  // Quest generation tracking
  week_identifier?: string; // e.g., "2025-W40"
  generation_batch_id?: string;
  assignment_group?: string[]; // For group assignments
}

export interface ChoreCompletion {
  id: string;
  user_id: string;
  chore_id: string;
  chore_instance_id?: string;
  household_id: string;
  points_earned: number;
  completed_at: string;
  chore_title?: string;
  chore_difficulty?: number;
  assignment_strategy?: string;
  notes?: string;
  photo_url?: string;
  created_at: string;
  updated_at: string;
}

export interface QuestGenerationLog {
  id: string;
  household_id?: string;
  week_identifier: string; // e.g., "2025-W36"
  generation_date: string;
  quests_generated: number;
  instances_created: number;
  errors: string[];
  success: boolean;
  execution_time_ms: number;
  created_at: string;
}

export interface XPTransaction {
  id: string;
  profile_id: string; // Changed from user_id to profile_id
  completion_id?: string;
  xp_amount: number;
  reason: string;
  created_at: string;
}

export interface PointTransaction {
  id: string;
  profile_id: string; // Changed from user_id to profile_id
  completion_id?: string;
  claim_id?: string;
  points_amount: number;
  reason?: string;
  created_at: string;
}

export interface Unlockable {
  id: string;
  key: string;
  name: string;
  description?: string;
  type: 'background' | 'icon' | 'badge';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlock_level: number;
  image_url?: string;
}

export interface UserUnlock {
  id: string;
  profile_id: string; // Changed from user_id to profile_id
  unlockable_id: string;
  unlocked_at: string;
}

// Reward Pool System Types (Random Milestone Rewards)
export type RewardUnlockType = 'avatar' | 'theme';

export interface RewardPoolItem {
  id: string;
  reward_type: RewardUnlockType;
  reward_id: string; // ID of the specific avatar/theme
  name: string;
  description?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  is_active: boolean;
  created_at: string;
}

export interface UserRewardUnlock {
  id: string;
  profile_id: string;
  reward_pool_id: string;
  unlocked_at_level: number;
  unlocked_at: string;
}

// Milestone levels are determined programmatically (level % 5 === 0)
// This allows infinite scaling without database limitations
