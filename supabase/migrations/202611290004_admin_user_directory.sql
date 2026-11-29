CREATE OR REPLACE FUNCTION public.get_admin_user_directory(
  p_search TEXT DEFAULT '',
  p_role TEXT DEFAULT 'all',
  p_store_status TEXT DEFAULT 'all',
  p_page INTEGER DEFAULT 1
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  clean_search TEXT := lower(btrim(COALESCE(p_search, '')));
  page_offset BIGINT;
BEGIN
  IF char_length(clean_search) > 100 THEN
    RAISE EXCEPTION 'Search text must be 100 characters or fewer';
  END IF;
  IF p_role IS NULL OR p_role NOT IN ('all', 'shopper', 'seller', 'moderator') THEN
    RAISE EXCEPTION 'Invalid user role filter';
  END IF;
  IF p_store_status IS NULL OR p_store_status NOT IN (
    'all', 'no_store', 'draft', 'pending_review', 'awaiting_verification',
    'approved', 'rejected', 'suspended'
  ) THEN
    RAISE EXCEPTION 'Invalid store status filter';
  END IF;
  IF p_page IS NULL OR p_page < 1 OR p_page > 1000000 THEN
    RAISE EXCEPTION 'Page number must be between 1 and 1000000';
  END IF;

  page_offset := (p_page::BIGINT - 1) * 25;

  RETURN (
    WITH all_users AS NOT MATERIALIZED (
      SELECT
        COALESCE(
          NULLIF(trim(concat_ws(
            ' ',
            NULLIF(u.raw_user_meta_data ->> 'first_name', ''),
            NULLIF(u.raw_user_meta_data ->> 'last_name', '')
          )), ''),
          NULLIF(trim(p.username), '')
        ) AS name,
        COALESCE(u.email, '') AS email,
        CASE
          WHEN a.user_id IS NOT NULL THEN 'moderator'
          WHEN s.user_id IS NOT NULL THEN 'seller'
          ELSE 'shopper'
        END AS role,
        s.shop_name AS store_name,
        s.status AS store_status,
        COALESCE(NULLIF(trim(p.phone_number), ''), NULLIF(trim(u.phone), '')) AS phone_number,
        u.created_at AS joined_at,
        p.username
      FROM auth.users u
      LEFT JOIN public.profiles p ON p.user_id = u.id
      LEFT JOIN public.stores s ON s.user_id = u.id
      LEFT JOIN public.store_admins a ON a.user_id = u.id
    ),
    filtered_users AS NOT MATERIALIZED (
      SELECT *
      FROM all_users u
      WHERE (
        clean_search = ''
        OR position(clean_search IN lower(COALESCE(u.name, ''))) > 0
        OR position(clean_search IN lower(u.email)) > 0
        OR position(clean_search IN lower(COALESCE(u.username, ''))) > 0
      )
        AND (p_role = 'all' OR u.role = p_role)
        AND (
          p_store_status = 'all'
          OR (p_store_status = 'no_store' AND u.store_status IS NULL)
          OR u.store_status = p_store_status
        )
    )
    SELECT jsonb_build_object(
      'totalCount', (SELECT count(*) FROM filtered_users),
      'users', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'name', page.name,
            'email', page.email,
            'role', page.role,
            'storeName', page.store_name,
            'storeStatus', page.store_status,
            'joinedAt', page.joined_at,
            'phoneNumber', page.phone_number
          )
          ORDER BY page.joined_at DESC, page.email ASC
        )
        FROM (
          SELECT *
          FROM filtered_users
          ORDER BY joined_at DESC, email ASC
          LIMIT 25
          OFFSET page_offset
        ) page
      ), '[]'::JSONB)
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_user_directory(TEXT, TEXT, TEXT, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_user_directory(TEXT, TEXT, TEXT, INTEGER)
  TO service_role;
