-- Store reports are anonymous: no account is needed and no account id is stored.
-- Store sites run on their own subdomains and do not share the main site's sign-in session,
-- so requiring an account made reporting impossible there.
-- reporter_hash is a salted SHA-256 of the reporter's network address. It is used only to stop
-- duplicate open reports and to rate limit; it cannot be turned back into an address.

ALTER TABLE public.store_reports ALTER COLUMN reporter_id DROP NOT NULL;
ALTER TABLE public.store_reports ADD COLUMN IF NOT EXISTS reporter_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS store_reports_one_open_per_store_hash_idx
  ON public.store_reports (store_id, reporter_hash)
  WHERE status = 'open' AND reporter_hash IS NOT NULL;

-- Reports now go only through the store-report Edge Function (service role), which rate limits them.
DROP POLICY IF EXISTS "Users create reports as themselves" ON public.store_reports;
REVOKE INSERT ON public.store_reports FROM authenticated;
