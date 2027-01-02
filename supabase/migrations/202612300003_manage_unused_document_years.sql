BEGIN;

-- The non-cascading foreign key enforces the zero-document rule even for
-- concurrent inserts and documents hidden from the editor by row security.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint fk
    JOIN pg_attribute doc ON doc.attrelid = fk.conrelid AND doc.attname = 'financial_year'
    JOIN pg_attribute yr ON yr.attrelid = fk.confrelid AND yr.attname = 'start_year'
    WHERE fk.contype = 'f' AND fk.conrelid = 'public.bis_doc_manager'::regclass
      AND fk.confrelid = 'public.bis_doc_financial_years'::regclass
      AND fk.conkey = ARRAY[doc.attnum] AND fk.confkey = ARRAY[yr.attnum]
      AND fk.confupdtype IN ('a','r') AND fk.confdeltype IN ('a','r')
  ) THEN
    RAISE EXCEPTION 'Missing protective financial year foreign key. Check the financial year migration.';
  END IF;
END;
$$;

GRANT UPDATE (start_year), DELETE ON public.bis_doc_financial_years TO authenticated;
DROP POLICY IF EXISTS document_year_edit ON public.bis_doc_financial_years;
CREATE POLICY document_year_edit ON public.bis_doc_financial_years
  FOR UPDATE TO authenticated USING (
    lower(trim((select auth.jwt()) -> 'app_metadata' ->> 'role'))
      IN ('admin','masteradmin','superadmin','hod')
  );
DROP POLICY IF EXISTS document_year_delete ON public.bis_doc_financial_years;
CREATE POLICY document_year_delete ON public.bis_doc_financial_years
  FOR DELETE TO authenticated USING (
    lower(trim((select auth.jwt()) -> 'app_metadata' ->> 'role'))
      IN ('admin','masteradmin','superadmin','hod')
  );

NOTIFY pgrst, 'reload schema';
COMMIT;
