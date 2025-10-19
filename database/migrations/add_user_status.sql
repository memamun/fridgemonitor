-- Add status column to user_profiles table
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Active' 
CHECK (status IN ('Active', 'Inactive', 'Pending'));

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_status ON user_profiles(status);

-- Update existing users to have Active status
UPDATE user_profiles 
SET status = 'Active' 
WHERE status IS NULL;

-- Add last_login_at column for tracking user activity
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;

-- Create index for last login tracking
CREATE INDEX IF NOT EXISTS idx_user_profiles_last_login ON user_profiles(last_login_at);

-- Add trigger to update last_login_at when user logs in
CREATE OR REPLACE FUNCTION update_user_last_login()
RETURNS TRIGGER AS $$
BEGIN
  -- Update last_login_at when user signs in
  IF NEW.last_sign_in_at IS DISTINCT FROM OLD.last_sign_in_at THEN
    UPDATE user_profiles 
    SET last_login_at = NEW.last_sign_in_at
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on auth.users table
DROP TRIGGER IF EXISTS update_user_last_login_trigger ON auth.users;
CREATE TRIGGER update_user_last_login_trigger
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION update_user_last_login();
