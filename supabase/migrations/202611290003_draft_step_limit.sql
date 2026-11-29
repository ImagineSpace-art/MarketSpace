-- The application wizard now has seven steps (business verification is step 5, policies
-- step 6, review step 7). Saving step 6 records current_step = 7, which the old limit of 6
-- refused, so the draft could not be saved.
ALTER TABLE public.store_registration_drafts
  DROP CONSTRAINT IF EXISTS store_registration_drafts_current_step_check;
ALTER TABLE public.store_registration_drafts
  ADD CONSTRAINT store_registration_drafts_current_step_check
    CHECK (current_step BETWEEN 1 AND 7);

-- Drafts saved under the old numbering were already past the location step but have no
-- business evidence. Send them back to the new business verification step.
UPDATE public.store_registration_drafts
SET current_step = 5
WHERE status IN ('draft', 'rejected')
  AND current_step >= 5
  AND (data -> 'business') IS NULL;
