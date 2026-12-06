-- =====================================================
-- Add Muse Name Column to Profiles Table
-- =====================================================
-- This migration adds a muse_name column to the profiles table
-- and updates the trigger function to handle it during sign-up

-- =====================================================
-- 1. Add muse_name column to profiles table
-- =====================================================
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS muse_name TEXT NOT NULL DEFAULT '';

-- =====================================================
-- 2. Update the handle_new_user function to accept muse_name
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, muse_name)
  VALUES (
    NEW.id, 
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'muse_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Migration Complete!
-- =====================================================
-- The profiles table now includes a muse_name column.
-- The trigger will automatically populate it from user metadata during sign-up.
