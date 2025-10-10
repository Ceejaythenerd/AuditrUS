-- Allow authenticated users to create a firm record during self-service signup
DROP POLICY IF EXISTS "Partners can insert firms" ON firms;
DROP POLICY IF EXISTS "Users can create firms" ON firms;

CREATE POLICY "Self service signup can create firms"
  ON firms FOR INSERT
  TO authenticated
  WITH CHECK (true);
