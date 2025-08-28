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

// Database types based on new schema
export interface Household {
  id: string;
  name: string;
  created_by?: string;
  subscription_active: boolean;
  subscription_expires_at?: string;
  invite_code: string;
  settings: Record<string, any>;
  created_at: string;
}

export interface HouseholdMember {
  id: string;
  household_id: string;
  user_id: string;
  display_name: string;
  avatar_url?: string;
  role: 'admin' | 'parent' | 'kid';
  joined_at: string;
}

export interface Chore {
  id: string;
  household_id: string;
  title: string;
  description?: string;
  recurrence: 'once' | 'daily' | 'weekly' | 'monthly' | 'seasonal';
  recurrence_days?: number[];
  weight: number;
  point_value: number;
  min_age?: number;
  active: boolean;
  created_by?: string;
  created_at: string;
}

export interface ChoreInstance {
  id: string;
  chore_id: string;
  assigned_to?: string;
  due_date: string;
  status: 'assigned' | 'submitted' | 'approved' | 'skipped';
  notes?: string;
  photo_url?: string;
  created_at: string;
}

export interface ChoreCompletion {
  id: string;
  instance_id: string;
  completed_by?: string;
  completed_at: string;
  xp_awarded: number;
  points_awarded: number;
  approved_by?: string;
  approved_at?: string;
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
  created_by?: string;
  created_at: string;
}

export interface RewardClaim {
  id: string;
  reward_id: string;
  claimed_by?: string;
  points_spent: number;
  status: 'pending' | 'approved' | 'fulfilled';
  claimed_at: string;
  approved_by?: string;
  approved_at?: string;
}

export interface XPTransaction {
  id: string;
  user_id: string;
  completion_id?: string;
  xp_amount: number;
  reason: string;
  created_at: string;
}

export interface PointTransaction {
  id: string;
  user_id: string;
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
  user_id: string;
  unlockable_id: string;
  unlocked_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  active_background?: string;
  active_icon?: string;
  notification_settings: Record<string, any>;
  created_at: string;
}
