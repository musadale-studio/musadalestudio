-- Enable Row Level Security (RLS) on the tables
ALTER TABLE public.website_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_sections ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Enable read access for all users" ON public.website_pages;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.website_pages;
DROP POLICY IF EXISTS "Enable update for all users" ON public.website_pages;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.website_pages;

DROP POLICY IF EXISTS "Enable read access for all users" ON public.website_sections;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.website_sections;
DROP POLICY IF EXISTS "Enable update for all users" ON public.website_sections;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.website_sections;

-- Create policies for website_pages to allow ALL operations for anon (public) users
CREATE POLICY "Enable read access for all users" ON public.website_pages
FOR SELECT USING (true);

CREATE POLICY "Enable insert for all users" ON public.website_pages
FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for all users" ON public.website_pages
FOR UPDATE USING (true);

CREATE POLICY "Enable delete for all users" ON public.website_pages
FOR DELETE USING (true);

-- Create policies for website_sections to allow ALL operations for anon (public) users
CREATE POLICY "Enable read access for all users" ON public.website_sections
FOR SELECT USING (true);

CREATE POLICY "Enable insert for all users" ON public.website_sections
FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for all users" ON public.website_sections
FOR UPDATE USING (true);

CREATE POLICY "Enable delete for all users" ON public.website_sections
FOR DELETE USING (true);

-- Ensure Realtime is enabled for these tables (safely)
DO $$
BEGIN
  -- Add website_pages if not already present
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'website_pages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.website_pages;
  END IF;

  -- Add website_sections if not already present
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'website_sections'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.website_sections;
  END IF;
END $$;
