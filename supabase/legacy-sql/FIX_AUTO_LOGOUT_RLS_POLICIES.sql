-- =====================================================
-- FIX AUTO-LOGOUT - ADD MISSING PROFILES RLS POLICIES
-- =====================================================
-- This is the ROOT CAUSE FIX for the auto-logout issue
-- The profiles table has RLS enabled but NO policies!

-- =====================================================
-- Step 1: Ensure RLS is enabled on profiles
-- =====================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- Step 2: Drop any existing policies (clean slate)
-- =====================================================
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;

-- =====================================================
-- Step 3: Create RLS policies for profiles table
-- =====================================================

-- Allow users to view ALL profiles (public profiles)
CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

-- Allow users to update their OWN profile
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow users to insert their own profile (for new signups)
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- =====================================================
-- CRITICAL FIX COMPLETE!
-- =====================================================
-- Users can now:
-- ✅ Read any profile (including their own)
-- ✅ Update only their own profile
-- ✅ Create their own profile on signup
-- 
-- This will STOP the auto-logout issue immediately!
