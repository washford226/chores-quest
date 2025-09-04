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
  avatar_emoji?: string; // Fun emoji avatars for kids
  avatar_url?: string;
  profile_type: 'parent' | 'kid';
  role: 'admin' | 'member'; // admin = household creator, member = regular
  pin_hash?: string; // Optional PIN hash for profile
  total_xp: number;
  current_level: number;
  created_at: string;
  updated_at: string;
}

export interface DeviceSession {
  id: string;
  household_id: string;
  device_name?: string; // "Tommy's iPad", "Kitchen Tablet", etc.
  platform?: string; // 'ios', 'android', 'web'
  last_active: string;
  created_at: string;
}

export interface HouseholdInvite {
  id: string;
  household_id: string;
  invite_code: string;
  invite_type: 'device' | 'email'; // device = join code, email = parent invite
  created_by: string; // Profile ID who created invite
  used_by_device?: string;
  expires_at: string;
  used_at?: string;
  created_at: string;
}

export interface Chore {
  id: string;
  household_id: string;
  title: string;
  description?: string;
  chore_type: 'once' | 'daily' | 'weekly' | 'monthly';
  // Daily recurrence settings
  daily_custom_days?: boolean; // true if custom days selected
  daily_days?: number[]; // 0=Sunday, 1=Monday, etc.
  // Weekly recurrence settings  
  weekly_frequency?: 'every' | 'every_other' | 'every_third' | 'custom'; // frequency type
  weekly_custom_weeks?: number[]; // [1,2,3,4] for weeks of month
  // Monthly recurrence settings
  monthly_timing?: 'early' | 'mid' | 'late'; // part of month
  monthly_day_type?: 'specific' | 'weekday'; // specific date or day of week
  monthly_day_value?: number; // day number or weekday (0=Sunday)
  weight: number; // Used as difficulty (1-5)
  point_value: number;
  min_age?: number;
  active: boolean;
  created_by: string; // Profile ID of creator
  created_at: string;
  // Quest generation tracking
  next_generation_date?: string;
  last_generated_week?: string;
  assignment_strategy: 'smart' | 'single' | 'group' | 'all';
}

export interface ChoreInstance {
  id: string;
  chore_id: string;
  household_id: string;
  assigned_to: string; // Profile ID
  due_date: string;
  status: 'pending' | 'completed' | 'overdue' | 'skipped';
  notes?: string;
  photo_url?: string;
  completed_at?: string;
  completed_by?: string; // Profile ID of who completed it
  xp_awarded: number;
  points_awarded: number;
  approved_by?: string; // Profile ID of approving parent
  created_at: string;
  updated_at: string;
  // Quest generation tracking
  week_identifier?: string; // e.g., "2025-W36"
  generation_batch_id?: string;
  assignment_group?: string[]; // For group assignments
}

export interface ChoreCompletion {
  id: string;
  instance_id: string;
  completed_by: string; // Profile ID
  completed_at: string;
  xp_awarded: number;
  points_awarded: number;
  approved_by?: string; // Profile ID of approving parent
  approved_at?: string;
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

export interface Reward {
  id: string;
  household_id: string;
  title: string;
  description?: string;
  point_cost: number;
  shared: boolean;
  max_claims: number;
  active: boolean;
  created_by: string; // Profile ID
  created_at: string;
}

export interface RewardClaim {
  id: string;
  reward_id: string;
  claimed_by: string; // Profile ID
  points_spent: number;
  status: 'pending' | 'approved' | 'fulfilled';
  claimed_at: string;
  approved_by?: string; // Profile ID
  approved_at?: string;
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

export interface ProfileSettings {
  id: string;
  profile_id: string; // Changed from user_id to profile_id
  active_background?: string;
  active_icon?: string;
  notification_settings: Record<string, any>;
  created_at: string;
}
