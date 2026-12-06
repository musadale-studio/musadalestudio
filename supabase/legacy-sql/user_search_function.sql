-- User Search Function
-- Allows searching authenticated users by muse name
-- Returns id, muse_name, and photo_url for search results

CREATE OR REPLACE FUNCTION search_users_by_muse_name(search_query TEXT)
RETURNS TABLE (
  id UUID,
  muse_name TEXT,
  photo_url TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only allow authenticated users to search
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  RETURN QUERY
  SELECT 
    p.id,
    p.muse_name,
    p.photo_url
  FROM profiles p
  WHERE 
    -- Fuzzy search on muse_name
    p.muse_name ILIKE '%' || search_query || '%'
    -- Only return results if search query is not empty
    AND LENGTH(TRIM(search_query)) > 0
  ORDER BY 
    -- Exact matches first, then partial matches
    CASE 
      WHEN LOWER(p.muse_name) = LOWER(search_query) THEN 0
      WHEN LOWER(p.muse_name) LIKE LOWER(search_query) || '%' THEN 1
      ELSE 2
    END,
    p.muse_name
  LIMIT 10;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION search_users_by_muse_name(TEXT) TO authenticated;
