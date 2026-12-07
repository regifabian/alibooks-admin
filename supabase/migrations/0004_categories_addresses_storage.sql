-- ============================================================
-- Ali Books — Kategori, Alamat (Address), dan Storage gambar
-- ------------------------------------------------------------
-- Jalankan di Supabase → SQL Editor → New query → paste → Run.
-- Aman dijalankan berulang (idempotent).
-- ============================================================


-- ------------------------------------------------------------
-- 1. TABEL CATEGORIES
--    name         : nama kategori (dipakai juga di books.category)
--    image_url    : foto/ikon kategori (boleh kosong → app pakai default)
--    show_on_home : tampil di bagian "Categories" beranda Flutter?
--    sort_order   : urutan tampil
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id           BIGSERIAL PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  image_url    TEXT NOT NULL DEFAULT '',
  show_on_home BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order   INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_select_policy" ON public.categories;
DROP POLICY IF EXISTS "categories_insert_policy" ON public.categories;
DROP POLICY IF EXISTS "categories_update_policy" ON public.categories;
DROP POLICY IF EXISTS "categories_delete_policy" ON public.categories;

CREATE POLICY "categories_select_policy" ON public.categories FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "categories_insert_policy" ON public.categories FOR INSERT TO authenticated, anon WITH CHECK (true);
CREATE POLICY "categories_update_policy" ON public.categories FOR UPDATE TO authenticated, anon USING (true) WITH CHECK (true);
CREATE POLICY "categories_delete_policy" ON public.categories FOR DELETE TO authenticated, anon USING (true);

GRANT ALL ON public.categories TO authenticated, service_role, anon;
GRANT USAGE, SELECT ON SEQUENCE public.categories_id_seq TO authenticated, service_role, anon;

-- 4 kategori yang sama dengan app Flutter
INSERT INTO public.categories (name, image_url, show_on_home, sort_order) VALUES
  ('Mindset',       'alibooks/icon/mindset.webp',       TRUE, 1),
  ('Communication', 'alibooks/icon/communication.webp', TRUE, 2),
  ('Productivity',  'alibooks/icon/productivity.webp',  TRUE, 3),
  ('Finance',       'alibooks/icon/finance.webp',       TRUE, 4)
ON CONFLICT (name) DO NOTHING;

-- Hapus kategori lama yang tidak ada di Flutter (Leadership, Parenting)
-- kalau tidak dipakai buku manapun.
DELETE FROM public.categories c
WHERE c.name IN ('Leadership', 'Parenting')
  AND NOT EXISTS (SELECT 1 FROM public.books b WHERE b.category = c.name);


-- ------------------------------------------------------------
-- 2. TABEL ADDRESSES (alamat pengiriman per user app Flutter)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.addresses (
  id             BIGSERIAL PRIMARY KEY,
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label          TEXT NOT NULL DEFAULT 'Home',
  recipient_name TEXT NOT NULL DEFAULT '',
  phone          TEXT NOT NULL DEFAULT '',
  street         TEXT NOT NULL DEFAULT '',
  village        TEXT NOT NULL DEFAULT '',
  rt             TEXT NOT NULL DEFAULT '',
  rw             TEXT NOT NULL DEFAULT '',
  district       TEXT NOT NULL DEFAULT '',
  regency        TEXT NOT NULL DEFAULT '',
  province       TEXT NOT NULL DEFAULT '',
  is_default     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS addresses_user_id_idx ON public.addresses (user_id);

ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "addresses_select_own" ON public.addresses;
DROP POLICY IF EXISTS "addresses_insert_own" ON public.addresses;
DROP POLICY IF EXISTS "addresses_update_own" ON public.addresses;
DROP POLICY IF EXISTS "addresses_delete_own" ON public.addresses;

CREATE POLICY "addresses_select_own" ON public.addresses
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "addresses_insert_own" ON public.addresses
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "addresses_update_own" ON public.addresses
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "addresses_delete_own" ON public.addresses
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;
GRANT ALL ON public.addresses TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.addresses_id_seq TO authenticated, service_role;


-- ------------------------------------------------------------
-- 3. STORAGE BUCKET untuk upload gambar buku & kategori dari admin
-- ------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('alibooks-images', 'alibooks-images', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

DROP POLICY IF EXISTS "alibooks_images_read"   ON storage.objects;
DROP POLICY IF EXISTS "alibooks_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "alibooks_images_update" ON storage.objects;
DROP POLICY IF EXISTS "alibooks_images_delete" ON storage.objects;

CREATE POLICY "alibooks_images_read" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'alibooks-images');
CREATE POLICY "alibooks_images_insert" ON storage.objects
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'alibooks-images');
CREATE POLICY "alibooks_images_update" ON storage.objects
  FOR UPDATE TO anon, authenticated
  USING (bucket_id = 'alibooks-images') WITH CHECK (bucket_id = 'alibooks-images');
CREATE POLICY "alibooks_images_delete" ON storage.objects
  FOR DELETE TO anon, authenticated USING (bucket_id = 'alibooks-images');


NOTIFY pgrst, 'reload schema';
