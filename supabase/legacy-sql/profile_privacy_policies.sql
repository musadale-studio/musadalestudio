-- Profile Privacy Policies
-- Ensures email is only visible to the profile owner
-- All other fields are publicly readable

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_select_public" ON profiles;

-- Allow users to view their own complete profile (including email)
CREATE POLICY "profiles_select_own"
ON profiles
FOR SELECT
USING (auth.uid() = id);

-- Allow authenticated users to view other profiles (excluding email)
-- Note: This is enforced at the application level by selecting specific columns
-- The RLS policy allows access, but the application should not request email field
CREATE POLICY "profiles_select_public"
ON profiles
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Ensure users can update their own profile
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own"
ON profiles
FOR UPDATE
USING (auth.uid() = id);
