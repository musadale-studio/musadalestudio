-- ================================================
-- FIXED ADMIN AUTHENTICATION SETUP (SHA256 Version)
-- ================================================
-- This version uses SHA256 instead of bcrypt to avoid pgcrypto issues
-- Run this in your Supabase SQL Editor

-- Step 1: Drop existing function and table
DROP FUNCTION IF EXISTS public.verify_admin_password(TEXT, TEXT);
DROP TABLE IF EXISTS public.admin_credentials CASCADE;

-- Step 2: Recreate admin_credentials table
CREATE TABLE public.admin_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Enable Row Level Security
ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;

-- Step 4: Create policy to prevent direct access
CREATE POLICY "Admin credentials access via RPC only" 
ON public.admin_credentials FOR ALL USING (false);

-- Step 5: Insert admin user with SHA256 hashed password
-- Password: "<ADMIN_PASSWORD>"
INSERT INTO public.admin_credentials (admin_email, password_hash)
VALUES ('<ADMIN_EMAIL>', encode(digest('<ADMIN_PASSWORD>', 'sha256'), 'hex'));

-- Step 6: Create RPC function using SHA256 (no pgcrypto crypt needed)
CREATE OR REPLACE FUNCTION public.verify_admin_password(
  user_email TEXT,
  plain_password TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  stored_hash TEXT;
  input_hash TEXT;
BEGIN
  -- Get the stored password hash
  SELECT password_hash INTO stored_hash
  FROM public.admin_credentials
  WHERE admin_email = user_email;
  
  -- If no record found, return false
  IF stored_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Hash the input password using SHA256
  input_hash := encode(digest(plain_password, 'sha256'), 'hex');
  
  -- Compare hashes
  RETURN (input_hash = stored_hash);
END;
$$;

-- Step 7: Grant execute permissions
GRANT EXECUTE ON FUNCTION public.verify_admin_password(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_admin_password(TEXT, TEXT) TO anon;

-- ================================================
-- VERIFICATION QUERIES
-- ================================================

-- Check if admin record exists (run after setup)
-- SELECT admin_email, created_at FROM public.admin_credentials;

-- Test password validation - should return TRUE
-- SELECT public.verify_admin_password('<ADMIN_EMAIL>', '<ADMIN_PASSWORD>');

-- Test wrong password - should return FALSE
-- SELECT public.verify_admin_password('<ADMIN_EMAIL>', 'wrongpassword');
