-- ============================================================
-- Ali Books — Tabel orders (Checkout & Transaction History)
-- ------------------------------------------------------------
-- Jalankan di Supabase → SQL Editor → New query → paste → Run.
-- Aman dijalankan berulang (idempotent).
--
-- Alur status:
--   processing  → dibuat otomatis saat user konfirmasi checkout di app
--   cancelled   → dibatalkan user (hanya bisa saat masih processing)
--   completed   → diselesaikan admin dari halaman Orders
-- ============================================================

CREATE TABLE IF NOT EXISTS public.orders (
  id                BIGSERIAL PRIMARY KEY,
  order_code        TEXT NOT NULL UNIQUE,
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_username TEXT NOT NULL DEFAULT '',
  customer_email    TEXT NOT NULL DEFAULT '',
  -- Snapshot buku yang dibeli:
  -- [{ "book_id", "title", "author", "price", "quantity", "image_url" }]
  items             JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal          NUMERIC NOT NULL DEFAULT 0,
  delivery_fee      NUMERIC NOT NULL DEFAULT 0,
  total             NUMERIC NOT NULL DEFAULT 0,
  shipping_address  TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'processing'
                    CHECK (status IN ('processing', 'completed', 'cancelled')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS orders_user_id_idx ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS orders_status_idx  ON public.orders (status);

COMMENT ON TABLE public.orders IS
  'Pesanan dari app Flutter (checkout). Status diubah admin / dibatalkan user.';

-- updated_at otomatis
CREATE OR REPLACE FUNCTION public.orders_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_updated_at ON public.orders;
CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_set_updated_at();

-- ------------------------------------------------------------
-- RLS: user hanya bisa melihat & membuat pesanan miliknya sendiri.
-- User TIDAK bisa mengedit pesanan; pembatalan lewat fungsi
-- cancel_order() di bawah. Admin memakai service_role (melewati RLS).
-- ------------------------------------------------------------
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orders_select_own" ON public.orders;
DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;

CREATE POLICY "orders_select_own" ON public.orders
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND status = 'processing');

REVOKE UPDATE, DELETE ON public.orders FROM authenticated, anon;
GRANT SELECT, INSERT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.orders_id_seq TO authenticated, service_role;

-- ------------------------------------------------------------
-- Pembatalan oleh user: hanya pesanan miliknya & masih 'processing'.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id BIGINT)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result public.orders;
BEGIN
  UPDATE public.orders
     SET status = 'cancelled'
   WHERE id = p_order_id
     AND user_id = auth.uid()
     AND status = 'processing'
  RETURNING * INTO result;

  IF result.id IS NULL THEN
    RAISE EXCEPTION 'Pesanan tidak ditemukan atau sudah tidak bisa dibatalkan.';
  END IF;

  RETURN result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cancel_order(BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order(BIGINT) TO authenticated;

NOTIFY pgrst, 'reload schema';
