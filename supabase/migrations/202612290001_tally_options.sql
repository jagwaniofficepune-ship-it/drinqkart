BEGIN;

CREATE TABLE public.petty_cash_tally_options (
  name text PRIMARY KEY CHECK (name = btrim(name) AND length(name) BETWEEN 1 AND 40),
  denom integer UNIQUE,
  CHECK (CASE WHEN denom IS NULL THEN
    lower(name) NOT IN ('cash','gpay','upi','card','phonepe','paytm','expense','general expense','card payments','gpay/upi','gpay/card')
    AND name ~ '[[:alpha:]]' AND name !~ '[[:cntrl:]]'
    ELSE denom BETWEEN 1 AND 100000 AND denom NOT IN (1,10,20,50,100,200,500)
      AND name = '₹' || denom::text END)
);
CREATE UNIQUE INDEX tally_options_name ON public.petty_cash_tally_options (lower(name));
ALTER TABLE public.petty_cash_tally_options ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.petty_cash_tally_options FROM anon, authenticated;
GRANT SELECT, INSERT ON public.petty_cash_tally_options TO authenticated;
CREATE POLICY tally_options_read ON public.petty_cash_tally_options FOR SELECT TO authenticated USING (true);
CREATE POLICY tally_options_create ON public.petty_cash_tally_options FOR INSERT TO authenticated WITH CHECK (true);

ALTER TABLE public.petty_cash_tallies ADD COLUMN custom_payments jsonb NOT NULL DEFAULT '[]'
  CHECK (jsonb_typeof(custom_payments) = 'array');
ALTER TABLE public.petty_cash_bank_audit ADD COLUMN custom_settlements jsonb NOT NULL DEFAULT '[]'
  CHECK (jsonb_typeof(custom_settlements) = 'array');
NOTIFY pgrst, 'reload schema';
COMMIT;
