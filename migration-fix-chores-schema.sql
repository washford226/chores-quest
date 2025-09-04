-- Fix chores table to match application schema
-- Run this in your Supabase SQL Editor

-- Add missing columns
ALTER TABLE public.chores 
ADD COLUMN IF NOT EXISTS chore_type text NOT NULL DEFAULT 'weekly',
ADD COLUMN IF NOT EXISTS weight integer NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS min_age integer NULL;

-- Add constraints for new columns
ALTER TABLE public.chores 
ADD CONSTRAINT IF NOT EXISTS chores_chore_type_check 
CHECK (chore_type IN ('once', 'daily', 'weekly', 'monthly'));

ALTER TABLE public.chores 
ADD CONSTRAINT IF NOT EXISTS chores_weight_check 
CHECK (weight IN (1, 3, 5));

-- Update the daily_custom_days column to match the new schema (boolean array instead of boolean)
-- First, let's see what data exists
-- SELECT id, daily_custom_days, daily_days FROM public.chores WHERE daily_custom_days IS NOT NULL;

-- For now, we'll keep the existing structure but you may need to update this later
-- The application expects daily_custom_days to be a boolean array of 7 elements
-- But your current schema has it as a single boolean with separate daily_days integer array

-- Optional: Update weekly_frequency to use integer instead of text
-- This would require data migration, so we'll leave it as text for now
-- but map 'every' -> 1, 'every_other' -> 2, 'every_third' -> 3 in the application

-- Add index on chore_type for better query performance
CREATE INDEX IF NOT EXISTS idx_chores_chore_type ON public.chores(chore_type);
CREATE INDEX IF NOT EXISTS idx_chores_weight ON public.chores(weight);
