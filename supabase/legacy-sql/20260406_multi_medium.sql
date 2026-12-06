ALTER TABLE public.projects 
ALTER COLUMN secondary_medium TYPE text[] 
USING (CASE WHEN secondary_medium IS NULL THEN ARRAY[]::text[] ELSE ARRAY[secondary_medium] END);

NOTIFY pgrst, 'reload schema';
