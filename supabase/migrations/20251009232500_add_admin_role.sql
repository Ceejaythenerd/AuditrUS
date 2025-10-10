-- Add admin role to user_role enum and extend firm policies
DO $$
BEGIN
  ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'admin';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Replace firm update policy to include admins
DROP POLICY IF EXISTS "Partners can update their firm" ON firms;
CREATE POLICY "Firm leaders can update their firm"
  ON firms FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT firm_id FROM profiles
      WHERE id = auth.uid() AND role IN ('partner', 'admin')
    )
  )
  WITH CHECK (
    id IN (
      SELECT firm_id FROM profiles
      WHERE id = auth.uid() AND role IN ('partner', 'admin')
    )
  );

-- Replace profile insert policy to include admins
DROP POLICY IF EXISTS "Partners can insert profiles in their firm" ON profiles;
CREATE POLICY "Firm leaders can insert profiles in their firm"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles
      WHERE id = auth.uid() AND role IN ('partner', 'admin')
    )
  );
