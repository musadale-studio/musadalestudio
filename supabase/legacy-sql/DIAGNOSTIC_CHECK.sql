-- =====================================================
-- DIAGNOSTIC QUERY - Run this to check your current setup
-- =====================================================
-- This will show you what's actually in your database

-- Check if profiles table exists and what columns it has
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
ORDER BY ordinal_position;

-- Check RLS status on profiles table
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename = 'profiles';

-- Check what RLS policies exist on profiles table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' 
  AND tablename = 'profiles';

-- Check if follows table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
    AND table_name = 'follows'
);

-- Check if projects table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
    AND table_name = 'projects'
);

-- Check if helper functions exist
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('get_follower_count', 'get_following_count', 'get_projects_count', 'is_following', 'handle_new_user');

-- Check storage buckets
SELECT id, name, public
FROM storage.buckets
WHERE name = 'profile-photos';

-- Check storage policies
SELECT policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE '%profile%';
