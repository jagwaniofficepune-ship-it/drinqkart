-- Apply after 202612300001_document_date_and_files.sql.
-- Export document_date first if you need the original day and month.
BEGIN;

-- Retire the date-specific rules and settings. Renewal dates are independent.
DROP TRIGGER IF EXISTS verify_document_date ON public.bis_doc_manager;
DROP TRIGGER IF EXISTS verify_type_date_settings ON public.bis_doc_manager_types;
DROP FUNCTION IF EXISTS public.check_document_date();
DROP FUNCTION IF EXISTS public.check_type_date_settings();
ALTER TABLE public.bis_doc_manager_types
  DROP COLUMN IF EXISTS date_label,
  DROP COLUMN IF EXISTS date_required;

CREATE TABLE IF NOT EXISTS public.bis_doc_financial_years (
  start_year smallint PRIMARY KEY CHECK (start_year BETWEEN 1000 AND 9998)
);
ALTER TABLE public.bis_doc_financial_years ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bis_doc_financial_years FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.bis_doc_financial_years TO authenticated;

DROP POLICY IF EXISTS document_year_read ON public.bis_doc_financial_years;
CREATE POLICY document_year_read ON public.bis_doc_financial_years
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS document_year_add ON public.bis_doc_financial_years;
CREATE POLICY document_year_add ON public.bis_doc_financial_years
  FOR INSERT TO authenticated WITH CHECK (
    lower(trim((select auth.jwt()) -> 'app_metadata' ->> 'role'))
      IN ('admin','masteradmin','superadmin','hod')
  );

-- Indian financial years start on 1 April. Seed the current year once.
INSERT INTO public.bis_doc_financial_years (start_year)
SELECT extract(year FROM (now() AT TIME ZONE 'Asia/Kolkata') - interval '3 months')::smallint
ON CONFLICT DO NOTHING;

-- Reuse the old column. January through March belong to the previous start year.
LOCK TABLE public.bis_doc_manager IN ACCESS EXCLUSIVE MODE;
DO $$
DECLARE
  has_date boolean;
  has_year boolean;
BEGIN
  SELECT bool_or(attname = 'document_date'), bool_or(attname = 'financial_year')
    INTO has_date, has_year
    FROM pg_attribute
    WHERE attrelid = 'public.bis_doc_manager'::regclass AND NOT attisdropped;

  IF has_date THEN
    INSERT INTO public.bis_doc_financial_years (start_year)
    SELECT DISTINCT extract(year FROM document_date - interval '3 months')::smallint
    FROM public.bis_doc_manager
    WHERE document_date IS NOT NULL
    ON CONFLICT DO NOTHING;

    IF has_year THEN
      -- Earlier version already added a year column with a foreign key.
      -- A user-selected year takes priority over a derived one.
      UPDATE public.bis_doc_manager
      SET financial_year = extract(year FROM document_date - interval '3 months')::smallint
      WHERE financial_year IS NULL AND document_date IS NOT NULL;
      ALTER TABLE public.bis_doc_manager DROP COLUMN document_date;
    ELSE
      ALTER TABLE public.bis_doc_manager
        ALTER COLUMN document_date TYPE smallint
        USING extract(year FROM document_date - interval '3 months')::smallint;
      ALTER TABLE public.bis_doc_manager RENAME COLUMN document_date TO financial_year;
      ALTER TABLE public.bis_doc_manager ADD CONSTRAINT bis_doc_manager_financial_year_fkey
        FOREIGN KEY (financial_year) REFERENCES public.bis_doc_financial_years(start_year);
    END IF;
  ELSIF NOT has_year THEN
    RAISE EXCEPTION 'Missing document_date. Apply 202612300001_document_date_and_files.sql first.';
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
COMMIT;
