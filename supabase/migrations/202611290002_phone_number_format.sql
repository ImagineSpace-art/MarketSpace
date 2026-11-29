-- Phone numbers are stored as +260 followed by nine digits that do not start with 0.
-- NOT VALID applies the rule to new and changed rows without failing on older data.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'store_endorsements_endorser_phone_format_check') THEN
    ALTER TABLE public.store_endorsements
      ADD CONSTRAINT store_endorsements_endorser_phone_format_check
      CHECK (endorser_phone ~ '^\+260[1-9][0-9]{8}$') NOT VALID;
  END IF;
END $$;
