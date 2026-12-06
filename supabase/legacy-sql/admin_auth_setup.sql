-- ================================================
-- SECURE ADMIN AUTHENTICATION SETUP
-- ================================================
-- This script sets up the secure admin authentication system
-- Run this in your Supabase SQL Editor

-- Step 1: Enable pgcrypto extension for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Step 2: Create admin_credentials table
CREATE TABLE IF NOT EXISTS public.admin_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Enable Row Level Security
ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;

-- Step 4: Create policy to prevent direct access
-- Only RPC functions can access this table
CREATE POLICY "Admin credentials access via RPC only" ON public.admin_credentials
  FOR ALL USING (false);

-- Step 5: Insert admin user with hashed password
-- Password: "<ADMIN_PASSWORD>" (will be hashed using crypt)
INSERT INTO public.admin_credentials (admin_email, password_hash)
VALUES ('<ADMIN_EMAIL>', crypt('<ADMIN_PASSWORD>', gen_salt('bf', 10)))
ON CONFLICT (admin_email) DO UPDATE
SET password_hash = crypt('<ADMIN_PASSWORD>', gen_salt('bf', 10)),
    updated_at = NOW();

-- Step 6: Create RPC function to verify admin password
CREATE OR REPLACE FUNCTION public.verify_admin_password(
  user_email TEXT,
  plain_password TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stored_hash TEXT;
BEGIN
  -- Get the stored password hash for the given email
  SELECT password_hash INTO stored_hash
  FROM public.admin_credentials
  WHERE admin_email = user_email;
  
  -- If no record found, return false
  IF stored_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Verify the password using pgcrypto
  RETURN (crypt(plain_password, stored_hash) = stored_hash);
END;
$$;

-- Step 7: Grant execute permission on the RPC function to authenticated users
GRANT EXECUTE ON FUNCTION public.verify_admin_password(TEXT, TEXT) TO authenticated;

-- Verification queries (optional - run these to test)
-- SELECT * FROM public.admin_credentials; -- Should show the admin record
-- SELECT public.verify_admin_password('<ADMIN_EMAIL>', '<ADMIN_PASSWORD>'); -- Should return true
-- SELECT public.verify_admin_password('<ADMIN_EMAIL>', 'wrongpassword'); -- Should return false
