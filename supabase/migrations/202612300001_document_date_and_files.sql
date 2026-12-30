BEGIN;
ALTER TABLE public.bis_doc_manager ADD COLUMN IF NOT EXISTS document_date date;

-- Seed existing types once if the earlier global Date Master was installed.
-- Leave that table intact for rollback. New installations do not create it.
DO $$
DECLARE
  seed boolean := NOT EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'bis_doc_manager_types'
      AND column_name = 'date_label'
  );
BEGIN
  ALTER TABLE public.bis_doc_manager_types
    ADD COLUMN IF NOT EXISTS date_label text NOT NULL DEFAULT 'Document Date'
      CHECK (length(trim(date_label)) BETWEEN 1 AND 60),
    ADD COLUMN IF NOT EXISTS date_required boolean NOT NULL DEFAULT false;
  IF seed AND to_regclass('public.bis_doc_date_master') IS NOT NULL THEN
    UPDATE public.bis_doc_manager_types
      SET date_label = m.label, date_required = m.required
      FROM public.bis_doc_date_master m WHERE m.singleton;
  END IF;
END;
$$;

-- Preserve the Date Master role restriction alongside existing type permissions.
CREATE OR REPLACE FUNCTION public.check_type_date_settings() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.date_label = 'Document Date' AND NOT NEW.date_required THEN RETURN NEW; END IF;
  ELSIF (NEW.date_label, NEW.date_required) IS NOT DISTINCT FROM (OLD.date_label, OLD.date_required) THEN
    RETURN NEW;
  END IF;
  IF current_user IN ('authenticated', 'anon') AND
    coalesce(lower(trim(auth.jwt()->'app_metadata'->>'role')), '') NOT IN ('admin','masteradmin','superadmin','hod') THEN
    RAISE EXCEPTION 'You do not have permission to change date settings.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS verify_type_date_settings ON public.bis_doc_manager_types;
CREATE TRIGGER verify_type_date_settings BEFORE INSERT OR UPDATE ON public.bis_doc_manager_types
  FOR EACH ROW EXECUTE FUNCTION public.check_type_date_settings();

CREATE OR REPLACE FUNCTION public.check_document_date() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  IF NEW.document_date IS NULL AND EXISTS (
    SELECT FROM public.bis_doc_manager_types WHERE id = NEW.type_id AND date_required
  ) THEN
    RAISE EXCEPTION 'Select a date for this document type.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS verify_document_date ON public.bis_doc_manager;
CREATE TRIGGER verify_document_date BEFORE INSERT OR UPDATE OF document_date, type_id ON public.bis_doc_manager
  FOR EACH ROW EXECUTE FUNCTION public.check_document_date();

INSERT INTO storage.buckets(id,name,public) VALUES ('business-documents','business-documents',false)
ON CONFLICT (id) DO UPDATE SET public = false;
DROP POLICY IF EXISTS document_upload ON storage.objects;
DROP POLICY IF EXISTS document_read ON storage.objects;
CREATE POLICY document_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'business-documents');
CREATE POLICY document_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'business-documents' AND EXISTS (
    SELECT 1 FROM public.bis_doc_manager d
    WHERE to_jsonb(d.files) @> jsonb_build_array(jsonb_build_object('path',storage.objects.name))
  ));
-- Keep existing attachment references editable, but block metadata-only uploads
-- from older clients. Check the object before inserting the document row, when
-- the normal read policy cannot yet see it.
CREATE OR REPLACE FUNCTION public.check_business_document_files() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  previous_files jsonb := '[]'::jsonb;
  attachment jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    previous_files := coalesce(to_jsonb(OLD.files), '[]'::jsonb);
  END IF;
  FOR attachment IN SELECT jsonb_array_elements(to_jsonb(NEW.files)) LOOP
    IF previous_files @> jsonb_build_array(attachment) THEN
      CONTINUE;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM storage.objects o
      WHERE o.bucket_id = 'business-documents'
        AND o.name = attachment->>'path'
        AND split_part(o.name, '/', 1) = attachment->>'id'
        AND o.owner_id = (auth.jwt()->>'sub')
        AND (o.metadata->>'size')::bigint = (attachment->>'size')::bigint
    ) THEN
      RAISE EXCEPTION 'Attachment missing from Supabase Storage. Refresh and upload the file again.';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_business_document_files() FROM PUBLIC;
DROP TRIGGER IF EXISTS verify_document_files ON public.bis_doc_manager;
CREATE TRIGGER verify_document_files BEFORE INSERT OR UPDATE OF files ON public.bis_doc_manager
  FOR EACH ROW EXECUTE FUNCTION public.check_business_document_files();

NOTIFY pgrst, 'reload schema';
COMMIT;
