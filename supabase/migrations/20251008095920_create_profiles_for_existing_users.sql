/*
  # Create Profiles for Existing Users
  
  ## Problem
  Existing users in auth.users don't have corresponding profiles,
  causing the app to fail when they try to sign in.
  
  ## Solution
  1. Create a default firm for legacy users
  2. Create profiles for all existing auth users who don't have profiles
  3. Set them up with default role (partner) so they can use the system
  
  ## Changes
  - Creates a "Legacy Firm" for existing users
  - Creates profile records for all auth.users without profiles
  - Assigns them to the legacy firm with partner role
*/

-- Create a default firm for existing users if none exists
INSERT INTO firms (id, name, slug, settings)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Default Firm',
  'default-firm',
  '{}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- Create profiles for all auth users who don't have profiles yet
INSERT INTO profiles (id, firm_id, email, full_name, role, is_active)
SELECT 
  u.id,
  '00000000-0000-0000-0000-000000000001' as firm_id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)) as full_name,
  'partner' as role,
  true as is_active
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;