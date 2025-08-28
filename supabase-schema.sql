-- ChoresQuest Database Schema
-- Run this in your Supabase SQL editor

-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Households (paid container - one subscription per family)
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references auth.users(id) on delete set null,
  subscription_active boolean default false,
  subscription_expires_at timestamptz,
  invite_code text unique default encode(gen_random_bytes(6), 'base64'),
  settings jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- Household members (links auth.users to households with roles)
create table public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  role text check (role in ('admin','parent','kid')) not null default 'kid',
  joined_at timestamptz default now(),
  unique(household_id, user_id)
);

-- Chores (templates - can be used once or recurring)
create table public.chores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households(id) on delete cascade,
  title text not null,
  description text,
  recurrence text check (recurrence in ('once','daily','weekly','monthly','seasonal')) not null default 'once',
  recurrence_days int[], -- for weekly: [1,3,5] = Mon,Wed,Fri (1=Monday)
  weight numeric default 1, -- for distribution fairness (not XP)
  point_value int default 0, -- points for parent rewards
  min_age int, -- minimum age to be assigned this chore
  active boolean default true,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- Chore instances (actual assignments)
create table public.chore_instances (
  id uuid primary key default gen_random_uuid(),
  chore_id uuid references public.chores(id) on delete cascade,
  assigned_to uuid references auth.users(id),
  due_date date not null,
  status text check (status in ('assigned','submitted','approved','skipped')) default 'assigned',
  notes text, -- kid can add notes when completing
  photo_url text, -- photo proof of completion
  created_at timestamptz default now()
);

-- Chore completions (when chores are finished)
create table public.chore_completions (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid references public.chore_instances(id) on delete cascade,
  completed_by uuid references auth.users(id),
  completed_at timestamptz default now(),
  xp_awarded int default 10, -- fixed XP per chore (handled by app)
  points_awarded int default 0, -- points for parent rewards
  approved_by uuid references auth.users(id), -- parent approval
  approved_at timestamptz
);

-- Parent-created rewards (custom prizes)
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households(id) on delete cascade,
  title text not null,
  description text,
  point_cost int not null,
  shared boolean default false, -- true = kids work together, false = individual
  max_claims int default 1, -- how many times can be claimed (useful for shared rewards)
  active boolean default true,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- Reward claims/redemptions
create table public.reward_claims (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid references public.rewards(id) on delete cascade,
  claimed_by uuid references auth.users(id),
  points_spent int not null,
  status text check (status in ('pending','approved','fulfilled')) default 'pending',
  claimed_at timestamptz default now(),
  approved_by uuid references auth.users(id),
  approved_at timestamptz
);

-- XP transaction log (every chore completion = +XP)
create table public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  completion_id uuid references public.chore_completions(id) on delete set null,
  xp_amount int not null,
  reason text default 'chore_completion',
  created_at timestamptz default now()
);

-- Points transaction log (for parent rewards)
create table public.point_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  completion_id uuid references public.chore_completions(id) on delete set null,
  claim_id uuid references public.reward_claims(id) on delete set null,
  points_amount int not null, -- positive for earning, negative for spending
  reason text,
  created_at timestamptz default now()
);

-- Unlockable items (backgrounds, icons, etc.)
create table public.unlockables (
  id uuid primary key default gen_random_uuid(),
  key text unique not null, -- e.g. "bg_forest", "icon_star"
  name text not null,
  description text,
  type text check (type in ('background','icon','badge')) not null,
  rarity text check (rarity in ('common','rare','epic','legendary')) default 'common',
  unlock_level int not null, -- level required to unlock
  image_url text -- URL to the asset
);

-- User unlocked items (inventory)
create table public.user_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  unlockable_id uuid references public.unlockables(id) on delete cascade,
  unlocked_at timestamptz default now(),
  unique(user_id, unlockable_id)
);

-- User settings/preferences
create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade unique,
  active_background text, -- key of selected background
  active_icon text, -- key of selected icon
  notification_settings jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- Push notification tokens
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  token text not null,
  platform text check (platform in ('ios','android','web')),
  device_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, device_id)
);

-- Enable Row Level Security (RLS)
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.chores enable row level security;
alter table public.chore_instances enable row level security;
alter table public.chore_completions enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_claims enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.point_transactions enable row level security;
alter table public.unlockables enable row level security;
alter table public.user_unlocks enable row level security;
alter table public.user_settings enable row level security;
alter table public.push_tokens enable row level security;

-- RLS Policies

-- Household members can read their household
create policy "household_members_read_own_household"
on public.households
for select using (
  id in (
    select household_id from public.household_members 
    where user_id = auth.uid()
  )
);

-- Users can read their own household membership and other members in same household
create policy "household_members_read_same_household"
on public.household_members
for select using (
  user_id = auth.uid() 
  or household_id in (
    select household_id from public.household_members 
    where user_id = auth.uid()
  )
);

-- Only admins can insert new household members (invites)
create policy "household_members_admin_insert"
on public.household_members
for insert with check (
  exists(
    select 1 from public.household_members 
    where household_id = NEW.household_id 
    and user_id = auth.uid() 
    and role = 'admin'
  )
);

-- Household members can read chores in their household
create policy "chores_read_household"
on public.chores
for select using (
  household_id in (
    select household_id from public.household_members 
    where user_id = auth.uid()
  )
);

-- Parents and admins can create/update chores
create policy "chores_parent_manage"
on public.chores
for all using (
  household_id in (
    select household_id from public.household_members 
    where user_id = auth.uid() 
    and role in ('admin', 'parent')
  )
);

-- Users can read their own transactions
create policy "xp_transactions_read_own"
on public.xp_transactions
for select using (user_id = auth.uid());

create policy "point_transactions_read_own"
on public.point_transactions
for select using (user_id = auth.uid());

-- Users can read their own unlocks and settings
create policy "user_unlocks_read_own"
on public.user_unlocks
for select using (user_id = auth.uid());

create policy "user_settings_manage_own"
on public.user_settings
for all using (user_id = auth.uid());

-- Unlockables are public (everyone can see what's available)
create policy "unlockables_public_read"
on public.unlockables
for select using (true);

-- Sample data: Insert default unlockables
insert into public.unlockables (key, name, description, type, unlock_level) values
  ('bg_default', 'Default Background', 'The classic ChoresQuest look', 'background', 1),
  ('bg_forest', 'Forest Adventure', 'Deep woods background', 'background', 3),
  ('bg_space', 'Space Explorer', 'Cosmic adventure background', 'background', 8),
  ('bg_underwater', 'Ocean Depths', 'Underwater world background', 'background', 15),
  ('bg_castle', 'Royal Castle', 'Majestic castle background', 'background', 25),
  
  ('icon_default', 'Default Avatar', 'Your starting avatar', 'icon', 1),
  ('icon_star', 'Shining Star', 'You''re a star performer!', 'icon', 2),
  ('icon_crown', 'Golden Crown', 'Royalty status unlocked', 'icon', 10),
  ('icon_rocket', 'Space Rocket', 'Blast off to new adventures', 'icon', 12),
  ('icon_dragon', 'Mighty Dragon', 'Legendary creature avatar', 'icon', 20),
  
  ('badge_helper', 'Helper Badge', 'First chore completed!', 'badge', 1),
  ('badge_streak', 'Streak Master', 'Completed chores 7 days in a row', 'badge', 5),
  ('badge_team', 'Team Player', 'Helped with shared rewards', 'badge', 7),
  ('badge_champion', 'Chore Champion', 'Ultimate chore master', 'badge', 30);

-- Function to create household member entry when user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Create user settings with defaults
  insert into public.user_settings (user_id, active_background, active_icon)
  values (new.id, 'bg_default', 'icon_default');
  
  -- Give default unlocks
  insert into public.user_unlocks (user_id, unlockable_id)
  select new.id, id from public.unlockables 
  where key in ('bg_default', 'icon_default', 'badge_helper');
  
  return new;
end;
$$;

-- Trigger for new users
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Utility functions for app logic

-- Function to get user's total XP
create or replace function public.get_user_total_xp(user_uuid uuid)
returns int
language sql
security definer
as $$
  select coalesce(sum(xp_amount), 0)::int
  from public.xp_transactions
  where user_id = user_uuid;
$$;

-- Function to get user's available points
create or replace function public.get_user_available_points(user_uuid uuid)
returns int
language sql
security definer
as $$
  select coalesce(sum(points_amount), 0)::int
  from public.point_transactions
  where user_id = user_uuid;
$$;

-- Function to generate household invite codes
create or replace function public.generate_invite_code()
returns text
language plpgsql
as $$
declare
  new_code text;
  code_exists boolean;
begin
  loop
    new_code := upper(encode(gen_random_bytes(3), 'base64'));
    -- Remove any padding and make it URL-safe
    new_code := replace(replace(new_code, '+', ''), '/', '');
    new_code := left(new_code, 6);
    
    select exists(select 1 from public.households where invite_code = new_code) into code_exists;
    exit when not code_exists;
  end loop;
  
  return new_code;
end;
$$;
