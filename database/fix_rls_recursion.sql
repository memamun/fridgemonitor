-- Fix infinite recursion in RLS policies
-- Run this in your Supabase SQL Editor

-- Step 1: Drop all existing policies that cause recursion
DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view profiles in their organization" ON user_profiles;
DROP POLICY IF EXISTS "Users can view fridges in their organization" ON fridges;
DROP POLICY IF EXISTS "Users can view readings in their organization" ON temperature_readings;
DROP POLICY IF EXISTS "Users can view alerts in their organization" ON alerts;

-- Step 2: Create simple, non-recursive policies

-- User profiles: Users can always see their own profile
CREATE POLICY "Users can view their own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

-- Fridges: Check organization_id directly without nested queries
CREATE POLICY "Users can view fridges in their organization"
  ON fridges FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.organization_id = fridges.organization_id
      AND (
        user_profiles.role IN ('hq_admin', 'branch_manager')
        OR user_profiles.branch_id = fridges.branch_id
      )
    )
  );

-- Temperature readings: Same pattern
CREATE POLICY "Users can view readings in their organization"
  ON temperature_readings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.organization_id = temperature_readings.organization_id
      AND (
        user_profiles.role IN ('hq_admin', 'branch_manager')
        OR user_profiles.branch_id = temperature_readings.branch_id
      )
    )
  );

-- Alerts: Same pattern
CREATE POLICY "Users can view alerts in their organization"
  ON alerts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.organization_id = alerts.organization_id
      AND (
        user_profiles.role IN ('hq_admin', 'branch_manager')
        OR user_profiles.branch_id = alerts.branch_id
      )
    )
  );
