-- ============================================================
-- Ali Books — Tabel wishlists
-- ------------------------------------------------------------
-- Cara menjalankan:
--   1. Buka https://supabase.com/dashboard/project/hezkitrixjiemzegtacg
--   2. SQL Editor → New query
--   3. Paste seluruh isi file ini → Run
--
-- Aman dijalankan berulang (idempotent).
-- Tabel ini menyimpan wishlist tiap user dari app Flutter.
-- Tiap baris = satu buku yang di-wishlist oleh satu user.
-- book_id pakai TEXT supaya kompatibel baik UUID maupun integer id.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.wishlists (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, book_id)
);

COMMENT ON TABLE public.wishlists IS
  'Wishlist buku per user dari app Flutter.';

-- RLS
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wishlists_select_own" ON public.wishlists;
DROP POLICY IF EXISTS "wishlists_insert_own" ON public.wishlists;
DROP POLICY IF EXISTS "wishlists_delete_own" ON public.wishlists;

-- User hanya bisa baca / tulis wishlist miliknya sendiri.
CREATE POLICY "wishlists_select_own"
  ON public.wishlists FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "wishlists_insert_own"
  ON public.wishlists FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "wishlists_delete_own"
  ON public.wishlists FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Akses untuk client authenticated
GRANT SELECT, INSERT, DELETE ON public.wishlists TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.wishlists_id_seq TO authenticated;
