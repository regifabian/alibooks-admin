-- ============================================================
-- Ali Books — Schema Supabase (Auth Auto-Confirm & Data Customer)
-- ------------------------------------------------------------
-- Cara menjalankan:
--   1. Buka dashboard Supabase (https://supabase.com/dashboard/project/hezkitrixjiemzegtacg)
--   2. Buka menu SQL Editor di sidebar kiri
--   3. Klik "New query", paste seluruh isi file ini, lalu klik "Run".
-- ============================================================

-- 1. Trigger agar setiap user yang Sign Up langsung ter-konfirmasi otomatis
--    (Bisa pakai email formalitas/bebas tanpa perlu buka email)
CREATE OR REPLACE FUNCTION public.auto_confirm_user()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NULL THEN
    NEW.email_confirmed_at := NOW();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_auto_confirm_user ON auth.users;

CREATE TRIGGER tr_auto_confirm_user
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_confirm_user();

-- 2. Tabel customers: satu baris per user yang sign up di app Flutter.
CREATE TABLE IF NOT EXISTS public.customers (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    TEXT NOT NULL DEFAULT '',
  email       TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.customers IS
  'Customer yang sign up lewat app Flutter. Dibaca oleh panel admin.';

-- 3. Row Level Security.
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "customers_select_all" ON public.customers;
DROP POLICY IF EXISTS "customers_insert_all" ON public.customers;
DROP POLICY IF EXISTS "customers_update_all" ON public.customers;

CREATE POLICY "customers_select_all"
  ON public.customers FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "customers_insert_all"
  ON public.customers FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "customers_update_all"
  ON public.customers FOR UPDATE
  TO authenticated, anon
  USING (true);

-- 4. Trigger: otomatis buat baris di customers tiap kali ada user baru sign up
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.customers (id, username, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_customer() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_customer();

-- 5. Beri izin akses
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated, service_role, anon;
