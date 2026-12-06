-- =====================================================
-- Fix handle_new_user Trigger for Extended Profiles
-- =====================================================
-- This fixes the auto-logout issue by ensuring the trigger
-- works correctly with the extended profiles table

-- Update the handle_new_user function to work with extended profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id, 
    email, 
    muse_name,
    photo_url,
    bio,
    bio_cta_text,
    bio_cta_url,
    location,
    social_links
  )
  VALUES (
    NEW.id, 
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'muse_name', ''),
    NULL,  -- photo_url starts as null
    NULL,  -- bio starts as null
    NULL,  -- bio_cta_text starts as null
    NULL,  -- bio_cta_url starts as null
    NULL,  -- location starts as null
    '{}'::jsonb  -- social_links starts as empty object
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Fix Complete!
-- =====================================================
-- The trigger now properly handles all columns in the extended profiles table
