# Authentication Troubleshooting Guide

## Issue: Users Not Appearing in Database

If users are signing up but not appearing in Supabase, here's how to diagnose and fix it:

## Step 1: Check Supabase Email Confirmation Settings

By default, Supabase requires email confirmation. This means:
- Users are created in `auth.users` but with `email_confirmed_at = NULL`
- They won't show up as "confirmed" until they click the email link
- The trigger to create profiles might not fire until confirmation

### Solution: Disable Email Confirmation (for development)

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard/project/kjpgcagmnjvsoqxzzdhv)
2. Navigate to **Authentication** → **Providers** → **Email**
3. Find **"Confirm email"** setting
4. **Disable it** (toggle OFF)
5. Save changes

Now users will be created immediately without needing email confirmation.

## Step 2: Run the SQL Migration Script

The profiles table and auto-creation trigger need to be set up:

1. Go to **SQL Editor** in Supabase
2. Copy the contents of `supabase_auth_setup.sql`
3. Paste and run it
4. Verify the `profiles` table exists in **Table Editor**

## Step 3: Check Existing Users

### View All Users (Including Unconfirmed)
Go to **Authentication** → **Users** in Supabase Dashboard to see ALL users, even unconfirmed ones.

### Manually Confirm Existing Users (if needed)
If you have users stuck in unconfirmed state, run this SQL:

```sql
-- View unconfirmed users
SELECT id, email, email_confirmed_at, created_at 
FROM auth.users 
WHERE email_confirmed_at IS NULL;

-- Manually confirm all users (DEVELOPMENT ONLY)
UPDATE auth.users 
SET email_confirmed_at = NOW(), 
    updated_at = NOW()
WHERE email_confirmed_at IS NULL;
```

### Create Profiles for Existing Users
If users exist in `auth.users` but not in `profiles`:

```sql
-- Create profiles for all existing users
INSERT INTO public.profiles (id, email)
SELECT id, email FROM auth.users
ON CONFLICT (id) DO NOTHING;
```

## Step 4: Test Sign-Up Again

After disabling email confirmation:
1. Try signing up a new user
2. Check **Authentication** → **Users** - user should appear immediately
3. Check **Table Editor** → `profiles` - profile should auto-create
4. User should be able to sign in immediately

## Step 5: Verify in Browser Console

Open browser DevTools (F12) and check:
1. **Console** - Look for any Supabase errors
2. **Network** tab - Check the response from sign-up API call
3. Look for error messages about email confirmation

## Common Issues & Solutions

### Issue: "Email not confirmed"
**Solution**: Disable email confirmation in Auth settings (see Step 1)

### Issue: "User exists but no profile"
**Solution**: Run the SQL to create profiles for existing users (see Step 3)

### Issue: "Trigger not firing"
**Solution**: Make sure you ran the full SQL migration script (see Step 2)

### Issue: "Invalid email format"
**Solution**: Use a valid email format (e.g., test@example.com)

## Production Considerations

**Important**: Email confirmation should be **enabled** in production for security.

For production:
1. Re-enable email confirmation
2. Configure email templates in **Authentication** → **Email Templates**
3. Set up a custom SMTP provider (optional but recommended)
4. Test the full email confirmation flow

## Quick Verification Checklist

- [ ] Email confirmation is disabled (for development)
- [ ] SQL migration script has been run
- [ ] `profiles` table exists
- [ ] Trigger `on_auth_user_created` exists
- [ ] RLS policies are enabled
- [ ] New sign-ups appear in Authentication → Users
- [ ] Profiles auto-create in profiles table
