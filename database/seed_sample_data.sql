-- Sample data for testing the Fridge Monitor application
-- Run this after setting up the schema and RLS policies

-- Insert sample organization
INSERT INTO organizations (id, name) VALUES
  ('550e8400-e29b-41d4-a716-446655440000', 'SPAR Group');

-- Insert sample branches
INSERT INTO branches (id, organization_id, name, address) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 'Branch-1', '123 Main Street, City, Country'),
  ('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', 'Branch-2', '456 Oak Avenue, City, Country');

-- Insert sample fridges for Branch-1
INSERT INTO fridges (id, organization_id, branch_id, fridge_id, name, type, location, min_temp, max_temp, status) VALUES
  ('550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'DF-001', 'Dairy Display Fridge', 'Display', 'Front of Store', 2.0, 4.0, 'Active'),
  ('550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'MF-001', 'Meat Freezer', 'Freezer', 'Butchery', -18.0, -15.0, 'Active'),
  ('550e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001', 'BF-001', 'Bakery Display Fridge', 'Display', 'Bakery', 2.0, 4.0, 'Active');

-- Note: User profiles will be created automatically when users sign up via Supabase Auth
-- You'll need to manually insert user profiles after creating auth users, or create a trigger to do this automatically

-- Example user profile insert (replace the ID with actual Supabase auth user ID):
-- INSERT INTO user_profiles (id, email, full_name, role, organization_id, branch_id) VALUES
--   ('auth-user-uuid-here', 'admin@spar.com', 'HQ Administrator', 'hq_admin', '550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440001');

-- Sample temperature readings (optional - for testing)
-- These would normally be created by users through the app
