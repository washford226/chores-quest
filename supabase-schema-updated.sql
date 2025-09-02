-- ChoresQuest Database Schema (Clean Tables Only)
-- Run this in your Supabase SQL editor after resetting your database

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Households (family containers)
CREATE TABLE public.households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  subscription_active boolean DEFAULT false,
  subscription_expires_at timestamptz,
  invite_code text UNIQUE NOT NULL DEFAULT upper(encode(gen_random_bytes(3), 'base64')),
  settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Profiles (both parents and kids - kid-friendly model)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid REFERENCES public.households(id) ON DELETE CASCADE,
  auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL, -- Only parents have auth users
  display_name text NOT NULL,
  avatar_emoji text DEFAULT '👤',
  avatar_url text,
  profile_type text CHECK (profile_type IN ('parent','kid')) NOT NULL,
  role text CHECK (role IN ('admin','member')) DEFAULT 'member',
  pin_hash text, -- Optional PIN for profile access
  total_xp integer DEFAULT 0,
  current_level integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Device sessions (multi-device household access)
CREATE TABLE public.device_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid REFERENCES public.households(id) ON DELETE CASCADE,
  device_name text DEFAULT 'Mobile Device',
  platform text,
  device_info text,
  last_active timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Chores (basic structure for future)
CREATE TABLE public.chores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid REFERENCES public.households(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  point_value int DEFAULT 0,
  active boolean DEFAULT true,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz DEFAULT now()
);

-- User settings (for auth compatibility)
CREATE TABLE public.user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  active_background text,
  active_icon text,
  notification_settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Unlockables (basic structure for future)
CREATE TABLE public.unlockables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  type text CHECK (type IN ('background','icon','badge')) NOT NULL,
  unlock_level int NOT NULL DEFAULT 1
);

-- User unlocks (for auth compatibility)
CREATE TABLE public.user_unlocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  unlockable_id uuid REFERENCES public.unlockables(id) ON DELETE CASCADE,
  unlocked_at timestamptz DEFAULT now(),
  UNIQUE(user_id, unlockable_id)
);

-- RLS is disabled for all tables (for now)
ALTER TABLE public.households DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.chores DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.unlockables DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_unlocks DISABLE ROW LEVEL SECURITY;

-- Insert minimal required data
INSERT INTO public.unlockables (key, name, description, type, unlock_level) VALUES
  ('bg_default', 'Default Background', 'Classic look', 'background', 1),
  ('icon_default', 'Default Avatar', 'Starting avatar', 'icon', 1),
  ('badge_helper', 'Helper Badge', 'First achievement', 'badge', 1);

-- Function to handle new user creation (for auth compatibility)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Create user settings with defaults
  INSERT INTO public.user_settings (user_id, active_background, active_icon)
  VALUES (NEW.id, 'bg_default', 'icon_default');
  
  -- Give default unlocks
  INSERT INTO public.user_unlocks (user_id, unlockable_id)
  SELECT NEW.id, id FROM public.unlockables 
  WHERE key IN ('bg_default', 'icon_default', 'badge_helper');
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Don't fail user creation if this fails
  RAISE WARNING 'Failed to create user_settings for user %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Trigger for new users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Utility function for household creation
CREATE OR REPLACE FUNCTION public.create_household_with_invite(
  household_name text,
  creator_auth_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  new_household_id uuid;
  new_invite_code text;
BEGIN
  -- Generate unique invite code
  new_invite_code := upper(encode(gen_random_bytes(3), 'base64'));
  
  -- Create household
  INSERT INTO public.households (name, created_by, invite_code)
  VALUES (household_name, creator_auth_id, new_invite_code)
  RETURNING id INTO new_household_id;
  
  RETURN new_household_id;
END;
$$;

SELECT 'Database schema created successfully!' AS status;
