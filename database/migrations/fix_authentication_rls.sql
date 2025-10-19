-- Fix RLS policies to prevent "Database error granting user" authentication errors
-- Based on GitHub issue #33268: https://github.com/supabase/supabase/issues/33268

-- Drop existing problematic RLS policies
DROP POLICY IF EXISTS "Users can view their own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "HQ admins can view all user profiles in their organization" ON public.user_profiles;
DROP POLICY IF EXISTS "HQ admins can insert user profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "HQ admins can update user profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Branch managers can view user profiles in their organization" ON public.user_profiles;
DROP POLICY IF EXISTS "Branch managers can update store staff profiles in their branch" ON public.user_profiles;

-- Recreate RLS policies with proper authentication flow support

-- 1. Allow users to view their own profile
CREATE POLICY "Users can view their own profile"
ON public.user_profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- 2. Allow HQ admins to view all user profiles within their organization
CREATE POLICY "HQ admins can view all user profiles in their organization"
ON public.user_profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles AS up_admin
    WHERE up_admin.id = auth.uid()
    AND up_admin.role = 'hq_admin'
    AND up_admin.organization_id = public.user_profiles.organization_id
  )
);

-- 3. Allow system to insert user profiles (WITH CHECK (true) for triggers)
CREATE POLICY "System can insert user profiles"
ON public.user_profiles FOR INSERT
TO authenticated
WITH CHECK (true);

-- 4. Allow users to update their own profile AND allow system updates
CREATE POLICY "Users can update their own profile and system updates"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (
  auth.uid() = id
  OR auth.role() = 'service_role'
)
WITH CHECK (
  auth.uid() = id
  OR auth.role() = 'service_role'
);

-- 5. Allow HQ admins to update user profiles within their organization
CREATE POLICY "HQ admins can update user profiles in their organization"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles AS up_admin
    WHERE up_admin.id = auth.uid()
    AND up_admin.role = 'hq_admin'
    AND up_admin.organization_id = public.user_profiles.organization_id
  )
  OR auth.role() = 'service_role'
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_profiles AS up_admin
    WHERE up_admin.id = auth.uid()
    AND up_admin.role = 'hq_admin'
    AND up_admin.organization_id = public.user_profiles.organization_id
  )
  OR auth.role() = 'service_role'
);

-- 6. Allow Branch Managers to view user profiles in their organization
CREATE POLICY "Branch managers can view user profiles in their organization"
ON public.user_profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles AS up_manager
    WHERE up_manager.id = auth.uid()
    AND up_manager.role = 'branch_manager'
    AND up_manager.organization_id = public.user_profiles.organization_id
  )
);

-- 7. Allow Branch Managers to update Store Staff profiles in their branch
CREATE POLICY "Branch managers can update store staff profiles in their branch"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles AS up_manager
    WHERE up_manager.id = auth.uid()
    AND up_manager.role = 'branch_manager'
    AND up_manager.branch_id = public.user_profiles.branch_id
  )
  AND public.user_profiles.role = 'store_staff'
  OR auth.role() = 'service_role'
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_profiles AS up_manager
    WHERE up_manager.id = auth.uid()
    AND up_manager.role = 'branch_manager'
    AND up_manager.branch_id = public.user_profiles.branch_id
  )
  AND public.user_profiles.role = 'store_staff'
  OR auth.role() = 'service_role'
);

-- Update branches policies to allow system operations
DROP POLICY IF EXISTS "Users can view branches in their organization" ON public.branches;
DROP POLICY IF EXISTS "HQ admins can insert branches" ON public.branches;
DROP POLICY IF EXISTS "HQ admins can update branches" ON public.branches;

-- Recreate branches policies with system support
CREATE POLICY "Users can view branches in their organization"
ON public.branches FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE public.user_profiles.id = auth.uid()
    AND public.user_profiles.organization_id = public.branches.organization_id
  )
);

CREATE POLICY "HQ admins can insert branches"
ON public.branches FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE public.user_profiles.id = auth.uid()
    AND public.user_profiles.role = 'hq_admin'
    AND public.user_profiles.organization_id = public.branches.organization_id
  )
  OR auth.role() = 'service_role'
);

CREATE POLICY "HQ admins can update branches"
ON public.branches FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE public.user_profiles.id = auth.uid()
    AND public.user_profiles.role = 'hq_admin'
    AND public.user_profiles.organization_id = public.branches.organization_id
  )
  OR auth.role() = 'service_role'
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE public.user_profiles.id = auth.uid()
    AND public.user_profiles.role = 'hq_admin'
    AND public.user_profiles.organization_id = public.branches.organization_id
  )
  OR auth.role() = 'service_role'
);

-- Update organizations policies to allow system operations
DROP POLICY IF EXISTS "Users can view their organization" ON public.organizations;

CREATE POLICY "Users can view their organization"
ON public.organizations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE public.user_profiles.id = auth.uid()
    AND public.user_profiles.organization_id = public.organizations.id
  )
);

-- Ensure all triggers use fully qualified table names
-- Update the user profile creation trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, role, organization_id, branch_id, status)
  VALUES (
    NEW.id,
    NEW.email,
    'store_staff', -- Default role
    (SELECT id FROM public.organizations LIMIT 1), -- Default to first organization
    NULL, -- No default branch
    'Active'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the last login trigger function
CREATE OR REPLACE FUNCTION public.update_user_last_login()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.last_sign_in_at IS DISTINCT FROM OLD.last_sign_in_at THEN
    UPDATE public.user_profiles
    SET last_login_at = NEW.last_sign_in_at
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
