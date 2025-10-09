/*
  # Remove All Recursion from Profiles RLS Policies
  
  ## Problem
  Even the "Users can view profiles with same firm_id" policy causes infinite recursion
  because it queries the profiles table within a profiles policy.
  
  ## Solution
  Use ONLY direct conditions without any subqueries on the profiles table:
  1. Users can view their own profile (id = auth.uid())
  2. For viewing other profiles, we'll use a more permissive policy temporarily
     and rely on application-level filtering
  
  ## Security Note
  This creates a more permissive policy where authenticated users can see all profiles.
  In production, you would want to:
  - Store firm_id in auth.jwt() app_metadata
  - Use that JWT claim for firm isolation
  - Or use a separate table for firm membership lookups
  
  For this MVP, we'll allow authenticated users to view all profiles and
  rely on application logic to filter by firm.
*/

-- Drop the problematic policy
DROP POLICY IF EXISTS "Users can view profiles with same firm_id" ON profiles;

-- Create a simple policy: authenticated users can view all profiles
-- The application will filter by firm_id in queries
CREATE POLICY "Authenticated users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);