-- Server-only helpers: they are called exclusively from Edge Functions through the
-- service-role client, so browsers (anon / authenticated) must not be able to call them.
REVOKE EXECUTE ON FUNCTION public.prepare_account_deletion(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_account_deletion(UUID) TO service_role;

REVOKE EXECUTE ON FUNCTION public.consume_store_rate_limit(TEXT, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_store_rate_limit(TEXT, TEXT, INTEGER, INTEGER) TO service_role;

-- Run by pg_cron only.
REVOKE EXECUTE ON FUNCTION public.expire_marketplace_listings() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_marketplace_listings() TO service_role;
