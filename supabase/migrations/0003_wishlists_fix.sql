-- ============================================================
-- Ali Books — Perbaikan / setup lengkap tabel wishlists
-- ------------------------------------------------------------
-- Jalankan di Supabase → SQL Editor → New query → paste → Run.
-- Aman dijalankan berulang (idempotent), dan aman walaupun
-- 0002_wishlists.sql sudah / belum pernah dijalankan.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.wishlists (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, book_id)
);

CREATE INDEX IF NOT EXISTS wishlists_user_id_idx ON public.wishlists (user_id);

ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wishlists_select_own" ON public.wishlists;
DROP POLICY IF EXISTS "wishlists_insert_own" ON public.wishlists;
DROP POLICY IF EXISTS "wishlists_update_own" ON public.wishlists;
DROP POLICY IF EXISTS "wishlists_delete_own" ON public.wishlists;

CREATE POLICY "wishlists_select_own" ON public.wishlists
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "wishlists_insert_own" ON public.wishlists
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "wishlists_update_own" ON public.wishlists
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "wishlists_delete_own" ON public.wishlists
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishlists TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.wishlists_id_seq TO authenticated;

-- Kalau admin menghapus buku, hapus juga buku itu dari semua wishlist.
CREATE OR REPLACE FUNCTION public.wishlists_cleanup_deleted_book()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.wishlists WHERE book_id = OLD.id::text;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS books_cleanup_wishlists ON public.books;
CREATE TRIGGER books_cleanup_wishlists
  AFTER DELETE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.wishlists_cleanup_deleted_book();

-- Supaya PostgREST langsung membaca perubahan schema.
NOTIFY pgrst, 'reload schema';
