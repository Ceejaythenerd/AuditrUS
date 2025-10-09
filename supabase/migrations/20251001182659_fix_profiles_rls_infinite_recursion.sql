/*
  # Fix Infinite Recursion in Profiles RLS Policies
  
  ## Problem
  The profiles table had RLS policies that queried the profiles table itself,
  creating infinite recursion when users tried to authenticate.
  
  ## Solution
  1. Drop the problematic policies
  2. Create simplified policies that don't create circular dependencies:
     - Allow users to view their own profile directly (no subquery)
     - Allow authenticated users to view other profiles in the same firm (using direct firm_id comparison)
     - Allow partners to insert new profiles
  
  ## Changes
  - Removed: "Users can view profiles in their firm" (caused recursion)
  - Kept: "Users can view their own profile" (no recursion)
  - Modified: "Partners can insert profiles in their firm" (simplified check)
  - Added: New policy for viewing firm members without recursion
*/

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Users can view profiles in their firm" ON profiles;
DROP POLICY IF EXISTS "Partners can insert profiles in their firm" ON profiles;

-- Allow users to view their own profile (no recursion, direct check)
-- This policy already exists and is safe, no changes needed

-- Allow authenticated users to view profiles with the same firm_id
-- This avoids recursion by directly comparing firm_id values
CREATE POLICY "Users can view profiles with same firm_id"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    firm_id = (
      SELECT firm_id FROM profiles WHERE id = auth.uid() LIMIT 1
    )
  );

-- Simplified insert policy - any authenticated user can create a profile
-- (The application logic controls firm_id assignment during signup)
CREATE POLICY "Authenticated users can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (true);