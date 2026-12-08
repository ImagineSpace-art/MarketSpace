-- The business video check is a live call on WhatsApp or Google Meet. The seller
-- chooses the platform and gives a contact in the application, and the moderator
-- records what was seen. The spoken live-presence code is removed.

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS video_call_platform TEXT,
  ADD COLUMN IF NOT EXISTS video_call_contact TEXT;

ALTER TABLE public.stores DROP CONSTRAINT IF EXISTS stores_video_call_check;
ALTER TABLE public.stores
  ADD CONSTRAINT stores_video_call_check CHECK (
    (video_call_platform IS NULL AND video_call_contact IS NULL)
    OR (video_call_platform = 'whatsapp' AND video_call_contact ~ '^\+260[1-9][0-9]{8}$')
    OR (video_call_platform = 'google_meet'
        AND char_length(video_call_contact) <= 254
        AND video_call_contact ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
  );

ALTER TABLE public.store_video_checks
  ADD COLUMN IF NOT EXISTS call_platform TEXT
    CHECK (call_platform IS NULL OR call_platform IN ('whatsapp', 'google_meet'));

ALTER TABLE public.store_video_checks
  DROP COLUMN IF EXISTS challenge_code,
  DROP COLUMN IF EXISTS code_expires_at,
  DROP COLUMN IF EXISTS code_matched;

DROP FUNCTION IF EXISTS public.business_start_video_check(UUID, UUID);
DROP FUNCTION IF EXISTS public.business_record_video_check(UUID, UUID, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, TEXT);

CREATE OR REPLACE FUNCTION public.business_start_video_check(p_store_id UUID, p_reviewer_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  check_row public.store_video_checks%ROWTYPE;
  chosen_platform TEXT;
BEGIN
  PERFORM public.business_assert_reviewer(p_store_id, p_reviewer_id);

  SELECT video_call_platform INTO chosen_platform FROM public.stores WHERE id = p_store_id;

  -- Replace any earlier unfinished check so only one is open.
  UPDATE public.store_video_checks
  SET status = 'failed', notes = 'Replaced by a new check', reviewed_by = p_reviewer_id, reviewed_at = statement_timestamp()
  WHERE store_id = p_store_id AND status = 'pending';

  INSERT INTO public.store_video_checks (store_id, call_platform, created_by)
  VALUES (p_store_id, chosen_platform, p_reviewer_id)
  RETURNING * INTO check_row;

  INSERT INTO public.business_verification_audit_log (store_id, actor_user_id, action, details)
  VALUES (p_store_id, p_reviewer_id, 'video_check_started',
          jsonb_build_object('check_id', check_row.id, 'platform', chosen_platform));

  RETURN jsonb_build_object('id', check_row.id, 'call_platform', check_row.call_platform);
END;
$$;

CREATE OR REPLACE FUNCTION public.business_record_video_check(
  p_check_id UUID,
  p_reviewer_id UUID,
  p_decision TEXT,
  p_originals_seen BOOLEAN,
  p_shop_shown BOOLEAN,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  check_row public.store_video_checks%ROWTYPE;
  clean_notes TEXT := trim(COALESCE(p_notes, ''));
BEGIN
  IF p_decision NOT IN ('passed', 'failed') THEN
    RAISE EXCEPTION 'Invalid video check decision';
  END IF;
  IF char_length(clean_notes) > 500 THEN
    RAISE EXCEPTION 'The notes must be 500 characters or fewer';
  END IF;

  SELECT * INTO check_row FROM public.store_video_checks WHERE id = p_check_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Video check not found';
  END IF;
  PERFORM public.business_assert_reviewer(check_row.store_id, p_reviewer_id);

  IF p_decision = 'passed' THEN
    IF p_originals_seen IS NOT TRUE OR p_shop_shown IS NOT TRUE THEN
      RAISE EXCEPTION 'Both video checks must be confirmed before the check can pass';
    END IF;
  ELSIF clean_notes = '' THEN
    RAISE EXCEPTION 'Notes are required when a video check fails';
  END IF;

  UPDATE public.store_video_checks
  SET status = p_decision,
      originals_seen = COALESCE(p_originals_seen, false),
      shop_shown = COALESCE(p_shop_shown, false),
      notes = NULLIF(clean_notes, ''),
      reviewed_by = p_reviewer_id,
      reviewed_at = statement_timestamp()
  WHERE id = p_check_id AND status = 'pending'
  RETURNING * INTO check_row;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Video check is no longer pending';
  END IF;

  INSERT INTO public.business_verification_audit_log (store_id, actor_user_id, action, reason, details)
  VALUES (
    check_row.store_id, p_reviewer_id,
    CASE WHEN p_decision = 'passed' THEN 'video_check_passed' ELSE 'video_check_failed' END,
    NULLIF(clean_notes, ''),
    jsonb_build_object('check_id', check_row.id)
  );

  RETURN jsonb_build_object('id', check_row.id, 'status', check_row.status);
END;
$$;

REVOKE ALL ON FUNCTION public.business_start_video_check(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.business_record_video_check(UUID, UUID, TEXT, BOOLEAN, BOOLEAN, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.business_start_video_check(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.business_record_video_check(UUID, UUID, TEXT, BOOLEAN, BOOLEAN, TEXT) TO service_role;
