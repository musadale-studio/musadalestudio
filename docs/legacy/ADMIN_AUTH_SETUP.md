# Admin Authentication Setup Guide

This guide will help you set up the secure admin authentication system for your mesh.muses application.

## Prerequisites

- Access to your Supabase dashboard
- Admin credentials for the Supabase project

## Step 1: Run the SQL Migration

1. Navigate to your Supabase project dashboard
2. Go to the **SQL Editor** (left sidebar)
3. Click **New Query**
4. Copy the contents of `supabase/admin_auth_setup.sql`
5. Paste into the SQL editor
6. Click **Run** to execute the script

### What This Script Does:

- ✅ Enables `pgcrypto` extension for password hashing
- ✅ Creates `admin_credentials` table with RLS enabled
- ✅ Inserts admin user `<ADMIN_EMAIL>` with hashed password
- ✅ Creates `verify_admin_password()` RPC function for server-side validation
- ✅ Sets up security policies to prevent direct table access

## Step 2: Verify the Setup

Run these verification queries in the SQL Editor:

```sql
-- Check if the admin record exists
SELECT admin_email, created_at FROM public.admin_credentials;

-- Test password validation (should return true)
SELECT public.verify_admin_password('<ADMIN_EMAIL>', '<ADMIN_PASSWORD>');

-- Test wrong password (should return false)
SELECT public.verify_admin_password('<ADMIN_EMAIL>', 'wrongpass');
```

## Step 3: Test the Admin Flow

1. **Scenario 1: Not logged in**
   - Navigate to `/admin`
   - Should redirect to `/home` with "Please log in first" message

2. **Scenario 2: Wrong user**
   - Log in as any user OTHER than `<ADMIN_EMAIL>`
   - Navigate to `/admin`
   - Should redirect to `/404` with "Access denied" message

3. **Scenario 3: Correct user, wrong password**
   - Log in as `<ADMIN_EMAIL>`
   - Navigate to `/admin`
   - Enter incorrect password
   - Should show "Invalid admin password" error

4. **Scenario 4: Correct user, correct password**
   - Log in as `<ADMIN_EMAIL>`
   - Navigate to `/admin`
   - Enter password: `<ADMIN_PASSWORD>`
   - Should successfully access admin panel

## Security Features

✅ **Email-based access control**: Only `<ADMIN_EMAIL>` can attempt admin access
✅ **Backend password validation**: Password verification happens server-side via RPC
✅ **Password hashing**: Password is hashed using bcrypt (cost factor 10)
✅ **No frontend credentials**: No passwords or validation logic exposed in client code
✅ **Row Level Security**: Direct database access to admin credentials is blocked

## Troubleshooting

### Error: "RPC function not found"
- Ensure the SQL migration ran successfully
- Check that `verify_admin_password` function exists in Supabase

### Error: "Authentication failed"
- Verify the `pgcrypto` extension is enabled
- Check that the admin record was inserted correctly
- Ensure RPC function has `authenticated` role permissions

### TypeScript errors
- The `types.ts` file has been updated with the RPC function signature
- Restart your development server if needed

## Changing the Admin Password

To change the admin password in the future, run this SQL:

```sql
UPDATE public.admin_credentials
SET password_hash = crypt('new_password_here', gen_salt('bf', 10)),
    updated_at = NOW()
WHERE admin_email = '<ADMIN_EMAIL>';
```

Replace `'new_password_here'` with your new password.

## Adding More Admin Users

To add additional admin users:

```sql
INSERT INTO public.admin_credentials (admin_email, password_hash)
VALUES ('another.admin@example.com', crypt('their_password', gen_salt('bf', 10)));
```

Then update `Admin.tsx` to include the new email in the allowed list.
