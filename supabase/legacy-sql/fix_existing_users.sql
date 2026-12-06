-- =====================================================
-- Quick Fix: Create Profiles for Existing Users
-- =====================================================
-- Run this if you have users in auth.users but not in profiles

-- First, check if profiles table exists
-- If not, run the full supabase_auth_setup.sql first!

-- View all users and their profile status
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at,
  u.created_at as user_created,
  p.created_at as profile_created,
  CASE 
    WHEN p.id IS NULL THEN 'NO PROFILE'
    ELSE 'HAS PROFILE'
  END as status
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
ORDER BY u.created_at DESC;

-- Manually confirm all unconfirmed users (DEVELOPMENT ONLY!)
UPDATE auth.users 
SET 
  email_confirmed_at = NOW(), 
  updated_at = NOW()
WHERE email_confirmed_at IS NULL;

-- Create profiles for all users who don't have one
INSERT INTO public.profiles (id, email)
SELECT id, email 
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles)
ON CONFLICT (id) DO NOTHING;

-- Verify all users now have profiles
SELECT 
  COUNT(*) as total_users,
  COUNT(p.id) as users_with_profiles,
  COUNT(*) - COUNT(p.id) as users_without_profiles
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id;
