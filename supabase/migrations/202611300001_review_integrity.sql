-- Store reviews: one review per shopper per store, and owner replies that are actually saved.

ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS reply TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS replied_at TIMESTAMPTZ;

-- Keep only the newest review where a shopper reviewed the same store more than once.
DELETE FROM public.reviews r
USING public.reviews newer
WHERE r.store_id IS NOT NULL
  AND r.store_id = newer.store_id
  AND r.reviewer_id = newer.reviewer_id
  AND (r.created_at, r.id::text) < (newer.created_at, newer.id::text);

CREATE UNIQUE INDEX IF NOT EXISTS reviews_one_per_reviewer_per_store
  ON public.reviews (reviewer_id, store_id)
  WHERE store_id IS NOT NULL;

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_reply_length_check;
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_reply_length_check CHECK (reply IS NULL OR char_length(reply) <= 1000);

-- Only the owner of the reviewed store can reply, and only the reply columns change.
CREATE OR REPLACE FUNCTION public.reply_to_review(p_review_id UUID, p_reply TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner UUID;
  v_reply TEXT := btrim(coalesce(p_reply, ''));
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in required';
  END IF;
  IF v_reply = '' OR char_length(v_reply) > 1000 THEN
    RAISE EXCEPTION 'Reply must be 1 to 1000 characters';
  END IF;

  SELECT s.user_id INTO v_owner
  FROM public.reviews r
  JOIN public.stores s ON s.id = r.store_id
  WHERE r.id = p_review_id;

  IF v_owner IS NULL OR v_owner <> auth.uid() THEN
    RAISE EXCEPTION 'Only the store owner can reply to this review';
  END IF;

  UPDATE public.reviews
  SET reply = v_reply, replied_at = now()
  WHERE id = p_review_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reply_to_review(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reply_to_review(UUID, TEXT) TO authenticated;
