BEGIN;

-- Only the shared list is editable here. Saved tallies retain their own
-- payment names, denominations and amounts, including after removal.
GRANT DELETE ON public.petty_cash_tally_options TO authenticated;
GRANT UPDATE (name, denom) ON public.petty_cash_tally_options TO authenticated;
DROP POLICY IF EXISTS tally_options_edit ON public.petty_cash_tally_options;
CREATE POLICY tally_options_edit ON public.petty_cash_tally_options
  FOR UPDATE TO authenticated
  USING (lower(trim((select auth.jwt()) -> 'app_metadata' ->> 'role'))
         IN ('admin', 'masteradmin', 'superadmin', 'hod'));
DROP POLICY IF EXISTS tally_options_remove ON public.petty_cash_tally_options;
CREATE POLICY tally_options_remove ON public.petty_cash_tally_options
  FOR DELETE TO authenticated
  USING (lower(trim((select auth.jwt()) -> 'app_metadata' ->> 'role'))
         IN ('admin', 'masteradmin', 'superadmin', 'hod'));

NOTIFY pgrst, 'reload schema';
COMMIT;
