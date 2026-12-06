ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS primary_medium text;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS secondary_medium text;
NOTIFY pgrst, 'reload schema';
