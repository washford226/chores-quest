-- Chores Quest Database Migration
-- This script creates the necessary tables for the enhanced chore system

-- Create chore_instances table
CREATE TABLE IF NOT EXISTS chore_instances (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chore_id UUID NOT NULL REFERENCES chores(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  assigned_to UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  due_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'overdue', 'skipped')),
  notes TEXT,
  photo_url TEXT,
  completed_at TIMESTAMPTZ,
  completed_by UUID REFERENCES profiles(id),
  xp_awarded INTEGER DEFAULT 0,
  points_awarded INTEGER DEFAULT 0,
  approved_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_chore_instances_assigned_to ON chore_instances(assigned_to);
CREATE INDEX IF NOT EXISTS idx_chore_instances_household_id ON chore_instances(household_id);
CREATE INDEX IF NOT EXISTS idx_chore_instances_status ON chore_instances(status);
CREATE INDEX IF NOT EXISTS idx_chore_instances_due_date ON chore_instances(due_date);
CREATE INDEX IF NOT EXISTS idx_chore_instances_completed_at ON chore_instances(completed_at);

-- Add RLS policies for chore_instances
ALTER TABLE chore_instances ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view chore instances from their household
CREATE POLICY "Users can view household chore instances" ON chore_instances
  FOR SELECT USING (
    household_id IN (
      SELECT household_id FROM profiles 
      WHERE auth_user_id = auth.uid() OR id = auth.uid()::text
    )
  );

-- Policy: Users can insert chore instances for their household
CREATE POLICY "Users can create household chore instances" ON chore_instances
  FOR INSERT WITH CHECK (
    household_id IN (
      SELECT household_id FROM profiles 
      WHERE auth_user_id = auth.uid() OR id = auth.uid()::text
    )
  );

-- Policy: Users can update chore instances in their household
CREATE POLICY "Users can update household chore instances" ON chore_instances
  FOR UPDATE USING (
    household_id IN (
      SELECT household_id FROM profiles 
      WHERE auth_user_id = auth.uid() OR id = auth.uid()::text
    )
  );

-- Policy: Users can delete chore instances from their household
CREATE POLICY "Users can delete household chore instances" ON chore_instances
  FOR DELETE USING (
    household_id IN (
      SELECT household_id FROM profiles 
      WHERE auth_user_id = auth.uid() OR id = auth.uid()::text
    )
  );

-- Update chores table to ensure it has all needed columns
ALTER TABLE chores 
  ADD COLUMN IF NOT EXISTS recurrence_days INTEGER[],
  ADD COLUMN IF NOT EXISTS min_age INTEGER,
  ADD COLUMN IF NOT EXISTS photo_required BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id);

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at trigger to chore_instances
CREATE TRIGGER update_chore_instances_updated_at 
  BEFORE UPDATE ON chore_instances 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically create chore instances based on recurrence
CREATE OR REPLACE FUNCTION create_recurring_chore_instances()
RETURNS void AS $$
DECLARE
  chore_record chores%ROWTYPE;
  profile_record profiles%ROWTYPE;
  next_due_date TIMESTAMPTZ;
BEGIN
  -- Loop through active recurring chores
  FOR chore_record IN 
    SELECT * FROM chores 
    WHERE active = true AND recurrence != 'once'
  LOOP
    -- Calculate next due date based on recurrence type
    CASE chore_record.recurrence
      WHEN 'daily' THEN
        next_due_date := CURRENT_DATE + INTERVAL '1 day';
      WHEN 'weekly' THEN
        next_due_date := CURRENT_DATE + INTERVAL '7 days';
      WHEN 'monthly' THEN
        next_due_date := CURRENT_DATE + INTERVAL '1 month';
      ELSE
        next_due_date := CURRENT_DATE + INTERVAL '1 day';
    END CASE;

    -- For now, we'll create instances manually through the app
    -- This function can be expanded later for automatic scheduling
    
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Create a view for easy querying of chore instances with related data
CREATE OR REPLACE VIEW chore_instances_with_details AS
SELECT 
  ci.*,
  c.title as chore_title,
  c.description as chore_description,
  c.point_value as chore_points,
  c.weight as chore_weight,
  c.photo_required as chore_photo_required,
  p.display_name as assignee_name,
  p.avatar_emoji as assignee_avatar,
  cb.display_name as completed_by_name
FROM chore_instances ci
JOIN chores c ON ci.chore_id = c.id
JOIN profiles p ON ci.assigned_to = p.id
LEFT JOIN profiles cb ON ci.completed_by = cb.id;

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON chore_instances TO authenticated;
GRANT SELECT ON chore_instances_with_details TO authenticated;

-- Insert some test data if chores exist but no instances
-- This is optional and can be removed in production
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM chores LIMIT 1) AND NOT EXISTS (SELECT 1 FROM chore_instances LIMIT 1) THEN
    -- Create some sample instances for existing chores
    INSERT INTO chore_instances (chore_id, household_id, assigned_to, due_date, status)
    SELECT 
      c.id,
      c.household_id,
      p.id,
      CURRENT_DATE + INTERVAL '1 day',
      'pending'
    FROM chores c
    JOIN profiles p ON p.household_id = c.household_id AND p.profile_type = 'kid'
    LIMIT 5;
  END IF;
END $$;

COMMENT ON TABLE chore_instances IS 'Individual instances of chores assigned to specific household members';
COMMENT ON COLUMN chore_instances.status IS 'Current status: pending, completed, overdue, skipped';
COMMENT ON COLUMN chore_instances.due_date IS 'When this chore instance should be completed';
COMMENT ON COLUMN chore_instances.completed_at IS 'When this instance was actually completed';
