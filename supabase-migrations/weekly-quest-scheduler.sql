-- Enhanced Quest Scheduling System Migration
-- This migration adds support for weekly quest generation with Supabase Edge Functions

-- 1. Update the chores table to support the new quest template system
ALTER TABLE chores 
ADD COLUMN IF NOT EXISTS daily_custom_days boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS daily_days integer[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS weekly_frequency text DEFAULT 'every',
ADD COLUMN IF NOT EXISTS weekly_custom_weeks integer[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS monthly_timing text DEFAULT 'early',
ADD COLUMN IF NOT EXISTS monthly_day_type text DEFAULT 'specific',
ADD COLUMN IF NOT EXISTS monthly_day_value integer DEFAULT 1,
ADD COLUMN IF NOT EXISTS next_generation_date timestamp with time zone DEFAULT NULL,
ADD COLUMN IF NOT EXISTS last_generated_week text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS assignment_strategy text DEFAULT 'smart';

-- Remove old columns if they exist
ALTER TABLE chores 
DROP COLUMN IF EXISTS recurrence_days,
DROP COLUMN IF EXISTS photo_required;

-- Add constraints for new columns
ALTER TABLE chores 
ADD CONSTRAINT chores_weekly_frequency_check 
CHECK (weekly_frequency IN ('every', 'every_other', 'every_third', 'custom'));

ALTER TABLE chores 
ADD CONSTRAINT chores_monthly_timing_check 
CHECK (monthly_timing IN ('early', 'mid', 'late'));

ALTER TABLE chores 
ADD CONSTRAINT chores_monthly_day_type_check 
CHECK (monthly_day_type IN ('specific', 'weekday'));

ALTER TABLE chores 
ADD CONSTRAINT chores_assignment_strategy_check 
CHECK (assignment_strategy IN ('smart', 'single', 'group', 'all'));

-- 2. Update chore_instances table to support enhanced scheduling
ALTER TABLE chore_instances 
ADD COLUMN IF NOT EXISTS household_id uuid REFERENCES households(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS week_identifier text DEFAULT NULL, -- e.g., "2025-W36"
ADD COLUMN IF NOT EXISTS generation_batch_id uuid DEFAULT gen_random_uuid(),
ADD COLUMN IF NOT EXISTS assignment_group text[] DEFAULT NULL; -- For group assignments

-- Update status enum if needed
ALTER TABLE chore_instances 
DROP CONSTRAINT IF EXISTS chore_instances_status_check;

ALTER TABLE chore_instances 
ADD CONSTRAINT chore_instances_status_check 
CHECK (status IN ('pending', 'completed', 'overdue', 'skipped'));

-- 3. Create quest_generation_log table for tracking
CREATE TABLE IF NOT EXISTS quest_generation_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id uuid REFERENCES households(id) ON DELETE CASCADE,
    week_identifier text NOT NULL, -- e.g., "2025-W36"
    generation_date timestamp with time zone DEFAULT now(),
    quests_generated integer DEFAULT 0,
    instances_created integer DEFAULT 0,
    errors text[] DEFAULT '{}',
    success boolean DEFAULT true,
    execution_time_ms integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);

-- 4. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_chores_next_generation_date ON chores(next_generation_date) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_chore_instances_week ON chore_instances(week_identifier);
CREATE INDEX IF NOT EXISTS idx_chore_instances_household_week ON chore_instances(household_id, week_identifier);
CREATE INDEX IF NOT EXISTS idx_quest_generation_log_week ON quest_generation_log(week_identifier);

-- 5. Create helper functions

-- Function to get the current week identifier (ISO week format)
CREATE OR REPLACE FUNCTION get_current_week_identifier()
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT TO_CHAR(CURRENT_DATE, 'IYYY"-W"IW');
$$;

-- Function to get next Monday's date
CREATE OR REPLACE FUNCTION get_next_monday()
RETURNS date
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE 
        WHEN EXTRACT(DOW FROM CURRENT_DATE) = 1 THEN CURRENT_DATE + INTERVAL '7 days'
        ELSE CURRENT_DATE + INTERVAL '1 day' * (8 - EXTRACT(DOW FROM CURRENT_DATE))
    END::date;
$$;

-- Function to get week start date from week identifier
CREATE OR REPLACE FUNCTION get_week_start_date(week_id text)
RETURNS date
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    year_part integer;
    week_part integer;
BEGIN
    year_part := SPLIT_PART(week_id, '-W', 1)::integer;
    week_part := SPLIT_PART(week_id, '-W', 2)::integer;
    
    -- Calculate the date of the Monday of the specified ISO week
    RETURN (DATE (year_part || '-01-04') + INTERVAL '7 days' * (week_part - 1) - 
            INTERVAL '1 day' * (EXTRACT(DOW FROM DATE (year_part || '-01-04')) - 2))::date;
END;
$$;

-- Function to check if a quest should be generated for a specific week
CREATE OR REPLACE FUNCTION should_generate_quest(
    chore_recurrence text,
    weekly_frequency text,
    weekly_custom_weeks integer[],
    monthly_timing text,
    monthly_day_type text,
    monthly_day_value integer,
    week_start_date date,
    created_at timestamp with time zone
)
RETURNS boolean
LANGUAGE plpgsql
AS $$
DECLARE
    week_of_month integer;
    weeks_since_creation integer;
    month_day_count integer;
    target_date date;
BEGIN
    CASE chore_recurrence
        WHEN 'once' THEN
            -- One-time quests generate only once, in the first week after creation
            RETURN week_start_date = DATE_TRUNC('week', created_at::date)::date + INTERVAL '7 days';
            
        WHEN 'daily' THEN
            -- Daily quests generate every week
            RETURN true;
            
        WHEN 'weekly' THEN
            weeks_since_creation := EXTRACT(WEEK FROM week_start_date) - EXTRACT(WEEK FROM created_at);
            
            CASE weekly_frequency
                WHEN 'every' THEN
                    RETURN true;
                WHEN 'every_other' THEN
                    RETURN weeks_since_creation % 2 = 0;
                WHEN 'every_third' THEN
                    RETURN weeks_since_creation % 3 = 0;
                WHEN 'custom' THEN
                    -- Check if current week of month is in custom weeks array
                    week_of_month := CEIL(EXTRACT(DAY FROM week_start_date) / 7.0)::integer;
                    RETURN week_of_month = ANY(weekly_custom_weeks);
                ELSE
                    RETURN false;
            END CASE;
            
        WHEN 'monthly' THEN
            -- Calculate target date based on monthly settings
            IF monthly_day_type = 'specific' THEN
                target_date := DATE_TRUNC('month', week_start_date) + INTERVAL '1 day' * (monthly_day_value - 1);
            ELSE
                -- Handle weekday-based monthly (e.g., first Sunday)
                target_date := DATE_TRUNC('month', week_start_date);
                -- This is simplified - you might want more complex logic for "early/mid/late" + weekday
            END IF;
            
            -- Check if target date falls within the current week
            RETURN target_date >= week_start_date AND target_date <= week_start_date + INTERVAL '6 days';
            
        ELSE
            RETURN false;
    END CASE;
END;
$$;

-- 6. Enable pg_cron extension (requires superuser privileges)
-- Note: This needs to be run by a database admin
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 7. Sample data update to set next_generation_date for existing chores
UPDATE chores 
SET next_generation_date = get_next_monday()
WHERE active = true 
  AND next_generation_date IS NULL;

-- 8. Grant necessary permissions for the Edge Function
-- These will be needed for the service role to access the tables
GRANT SELECT, INSERT, UPDATE, DELETE ON quest_generation_log TO service_role;
GRANT SELECT, UPDATE ON chores TO service_role;
GRANT SELECT, INSERT ON chore_instances TO service_role;

-- Create RLS policies for the new table
ALTER TABLE quest_generation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "quest_generation_log_access" ON quest_generation_log
    FOR ALL USING (true); -- Service role will handle access control

COMMENT ON TABLE quest_generation_log IS 'Tracks weekly quest generation runs for monitoring and debugging';
COMMENT ON FUNCTION should_generate_quest IS 'Determines if a quest template should generate instances for a given week';
COMMENT ON FUNCTION get_current_week_identifier IS 'Returns current week in ISO format (YYYY-WNN)';
COMMENT ON FUNCTION get_next_monday IS 'Returns the date of the next Monday';
