CREATE OR REPLACE FUNCTION public.business_assert_reviewer(p_store_id UUID, p_reviewer_id UUID)
RETURNS public.stores
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target_store public.stores%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.store_admins WHERE user_id = p_reviewer_id) THEN
    RAISE EXCEPTION 'Reviewer is not a moderator';
  END IF;
  SELECT * INTO target_store FROM public.stores WHERE id = p_store_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Store not found';
  END IF;
  IF target_store.user_id = p_reviewer_id THEN
    RAISE EXCEPTION 'Moderators cannot review their own store';
  END IF;
  IF target_store.status NOT IN ('pending_review', 'awaiting_verification', 'approved') THEN
    RAISE EXCEPTION 'Only applications under review or approved stores can be business verified';
  END IF;
  RETURN target_store;
END;
$$;

CREATE OR REPLACE FUNCTION public.business_assert_ready_for_approval(
  p_store_id UUID,
  p_reviewer_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target_store public.stores%ROWTYPE;
BEGIN
  target_store := public.business_assert_reviewer(p_store_id, p_reviewer_id);
  IF target_store.status IS DISTINCT FROM 'pending_review' THEN
    RAISE EXCEPTION 'Only applications pending review can be approved with business verification';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.store_business_documents
    WHERE store_id = p_store_id AND status = 'verified'
  ) THEN
    RAISE EXCEPTION 'A verified business document is required';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.store_video_checks
    WHERE store_id = p_store_id AND status = 'passed'
  ) THEN
    RAISE EXCEPTION 'A passed video check is required';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.store_endorsements
    WHERE store_id = p_store_id AND status = 'confirmed'
  ) THEN
    RAISE EXCEPTION 'A confirmed endorsement is required';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.business_approve_application(
  p_store_id UUID,
  p_reviewer_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target_store public.stores%ROWTYPE;
  approved_at TIMESTAMPTZ := statement_timestamp();
BEGIN
  PERFORM public.business_assert_ready_for_approval(p_store_id, p_reviewer_id);
  SELECT * INTO target_store FROM public.stores WHERE id = p_store_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Store not found';
  END IF;

  UPDATE public.stores
  SET status = 'approved',
      business_verification_required = true,
      business_verified_at = approved_at,
      rejection_reason = NULL
  WHERE id = p_store_id AND status = 'pending_review';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The application is no longer pending review';
  END IF;

  INSERT INTO public.business_verification_audit_log (store_id, actor_user_id, action, details)
  VALUES (
    p_store_id,
    p_reviewer_id,
    'business_verified_granted',
    jsonb_build_object('granted_with_approval', true)
  );

  INSERT INTO public.notifications (user_id, title, body, link_url)
  VALUES (
    target_store.user_id,
    'Your store is live and Business verified',
    format('Your store "%s" is live and Business verified.', target_store.shop_name),
    '/profile'
  );

  RETURN jsonb_build_object(
    'store_id', p_store_id,
    'status', 'approved',
    'business_verified_at', approved_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.business_assert_reviewer(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.business_assert_ready_for_approval(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.business_approve_application(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.business_assert_reviewer(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.business_assert_ready_for_approval(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.business_approve_application(UUID, UUID) TO service_role;
