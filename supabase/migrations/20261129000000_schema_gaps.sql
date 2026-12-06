-- Columns the app uses that no earlier migration created (found during repo-clean).
alter table public.project_assets add column if not exists thumbnail_url text;

notify pgrst, 'reload schema';
