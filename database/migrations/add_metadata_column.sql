-- Add metadata column to alerts table
-- This column will store additional alert information like temperature readings, etc.

ALTER TABLE alerts 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Add comment to explain the column
COMMENT ON COLUMN alerts.metadata IS 'Additional alert metadata (temperature readings, user info, etc.)';

-- Create index for better performance on metadata queries
CREATE INDEX IF NOT EXISTS idx_alerts_metadata ON alerts USING GIN (metadata);

-- Update RLS policies to include metadata column
-- Drop existing policies first
DROP POLICY IF EXISTS "Users can view alerts for their organization" ON alerts;
DROP POLICY IF EXISTS "Users can view alerts for their branch" ON alerts;
DROP POLICY IF EXISTS "Users can update alerts for their organization" ON alerts;
DROP POLICY IF EXISTS "Users can update alerts for their branch" ON alerts;
DROP POLICY IF EXISTS "Users can insert alerts for their organization" ON alerts;
DROP POLICY IF EXISTS "Users can insert alerts for their branch" ON alerts;

-- Recreate policies with metadata column
CREATE POLICY "Users can view alerts for their organization" ON alerts
  FOR SELECT USING (
    organization_id IN (
      SELECT organization_id 
      FROM user_profiles 
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view alerts for their branch" ON alerts
  FOR SELECT USING (
    branch_id IN (
      SELECT branch_id 
      FROM user_profiles 
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update alerts for their organization" ON alerts
  FOR UPDATE USING (
    organization_id IN (
      SELECT organization_id 
      FROM user_profiles 
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update alerts for their branch" ON alerts
  FOR UPDATE USING (
    branch_id IN (
      SELECT branch_id 
      FROM user_profiles 
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert alerts for their organization" ON alerts
  FOR INSERT WITH CHECK (
    organization_id IN (
      SELECT organization_id 
      FROM user_profiles 
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert alerts for their branch" ON alerts
  FOR INSERT WITH CHECK (
    branch_id IN (
      SELECT branch_id 
      FROM user_profiles 
      WHERE id = auth.uid()
    )
  );
