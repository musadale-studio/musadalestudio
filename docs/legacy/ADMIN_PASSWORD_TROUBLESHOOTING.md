# Admin Password Troubleshooting Guide

## Issue: Admin password "<ADMIN_PASSWORD>" not authenticating

### Quick Diagnosis

Open your browser's developer console when trying to log in to the admin panel. Look for these console messages to diagnose the issue:

1. **"RPC Response: { data: null, error: ... }"** - Check the error object
2. **Error messages in the toast notifications**

---

## Common Issues & Solutions

### Issue 1: "Function does not exist" Error

**Error message:** `function public.verify_admin_password(user_email => text, plain_password => text) does not exist`

**Cause:** The SQL migration script hasn't been executed in Supabase.

**Solution:**
1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Click **SQL Editor** in the left sidebar
4. Click **New Query**
5. Copy the entire contents from `supabase/admin_auth_setup.sql`
6. Paste into the editor
7. Click **Run** (or press Ctrl+Enter)
8. Wait for "Success. No rows returned" message
9. Try logging in again

---

### Issue 2: "Permission denied" Error

**Cause:** The RPC function doesn't have proper permissions for authenticated users.

**Solution:** Run this in Supabase SQL Editor:
```sql
GRANT EXECUTE ON FUNCTION public.verify_admin_password(TEXT, TEXT) TO authenticated;
```

---

### Issue 3: "Invalid admin password" (but password is correct)

**Cause:** The password hash in the database doesn't match, or the admin record doesn't exist.

**Solution:** Verify and fix the admin record:

```sql
-- Check if admin record exists
SELECT admin_email, created_at FROM public.admin_credentials;

-- If no record exists, insert it:
INSERT INTO public.admin_credentials (admin_email, password_hash)
VALUES ('<ADMIN_EMAIL>', crypt('<ADMIN_PASSWORD>', gen_salt('bf', 10)))
ON CONFLICT (admin_email) DO UPDATE
SET password_hash = crypt('<ADMIN_PASSWORD>', gen_salt('bf', 10)),
    updated_at = NOW();
```

---

### Issue 4: pgcrypto Extension Not Enabled

**Error in Supabase logs:** `function crypt(text, text) does not exist`

**Solution:** Enable pgcrypto extension:
```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

---

## Testing the Setup

Run these queries in Supabase SQL Editor to verify everything is working:

### 1. Check Extension
```sql
SELECT * FROM pg_extension WHERE extname = 'pgcrypto';
-- Should return 1 row
```

### 2. Check Admin Table
```sql
SELECT admin_email, created_at FROM public.admin_credentials;
-- Should show: <ADMIN_EMAIL>
```

### 3. Test Password Function
```sql
-- This should return TRUE
SELECT public.verify_admin_password('<ADMIN_EMAIL>', '<ADMIN_PASSWORD>');

-- This should return FALSE
SELECT public.verify_admin_password('<ADMIN_EMAIL>', 'wrongpassword');
```

### 4. Check RPC Permissions
```sql
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name = 'verify_admin_password';
-- Should return 1 row showing the function exists
```

---

## Still Not Working?

### Check Browser Console

1. Open DevTools (F12)
2. Go to **Console** tab
3. Try logging in
4. Look for the console.log messages:
   - "Attempting admin password validation..."
   - "User email: ..."
   - "RPC Response: ..."

### Check Supabase Logs

1. Go to Supabase Dashboard
2. Click **Logs** in sidebar
3. Select **Postgres Logs**
4. Try logging in and check for errors

### Verify Authentication

Make sure you're logged in with the correct email:
- The admin panel only works for `<ADMIN_EMAIL>`
- Check the browser console for "User email: <ADMIN_EMAIL>"
- If you see a different email, the password validation won't work

---

## Complete Reset

If all else fails, run this complete reset script in Supabase SQL Editor:

```sql
-- Drop existing function and table (if they exist)
DROP FUNCTION IF EXISTS public.verify_admin_password(TEXT, TEXT);
DROP TABLE IF EXISTS public.admin_credentials;

-- Enable extension
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Recreate table
CREATE TABLE public.admin_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Admin credentials access via RPC only" ON public.admin_credentials
  FOR ALL USING (false);

-- Insert admin
INSERT INTO public.admin_credentials (admin_email, password_hash)
VALUES ('<ADMIN_EMAIL>', crypt('<ADMIN_PASSWORD>', gen_salt('bf', 10)));

-- Create function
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
  SELECT password_hash INTO stored_hash
  FROM public.admin_credentials
  WHERE admin_email = user_email;
  
  IF stored_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  
  RETURN (crypt(plain_password, stored_hash) = stored_hash);
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.verify_admin_password(TEXT, TEXT) TO authenticated;
```

After running this, try logging in again with "<ADMIN_PASSWORD>".
