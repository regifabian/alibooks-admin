-- ============================================================
-- Ali Books — Pembayaran Midtrans Snap (tabel orders)
-- ------------------------------------------------------------
-- Jalankan di Supabase → SQL Editor → New query → paste → Run.
-- Jalankan setelah 0005_orders.sql. Aman dijalankan berulang (idempotent).
--
-- PENTING: kalau 0005_orders.sql dijalankan ulang, jalankan file ini lagi
-- sesudahnya. 0005 membuat kembali policy insert dan cancel_order() versi lama.
--
-- Alur status:
--   pending_payment → dibuat Edge Function create-payment saat checkout
--   processing      → pembayaran dikonfirmasi Midtrans (SUDAH LUNAS)
--   completed       → diselesaikan admin dari halaman Orders
--   cancelled       → dibatalkan user (hanya bisa saat masih pending_payment),
--                     atau pembayaran ditolak/dibatalkan Midtrans
--   expired         → batas waktu bayar habis
--
-- Pesanan lama berstatus processing dibiarkan apa adanya.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Status baru
-- ------------------------------------------------------------
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending_payment', 'processing', 'completed', 'cancelled', 'expired'));

ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'pending_payment';

-- ------------------------------------------------------------
-- 2. Data pembayaran
-- ------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_token           TEXT,
  ADD COLUMN IF NOT EXISTS payment_url             TEXT,
  ADD COLUMN IF NOT EXISTS payment_type            TEXT,        -- mis. qris, bank_transfer, gopay
  ADD COLUMN IF NOT EXISTS midtrans_transaction_id TEXT,
  ADD COLUMN IF NOT EXISTS midtrans_status         TEXT,        -- transaction_status mentah dari Midtrans
  ADD COLUMN IF NOT EXISTS paid_at                 TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_expires_at      TIMESTAMPTZ;

COMMENT ON TABLE public.orders IS
  'Pesanan dari app Flutter. Dibuat Edge Function create-payment; status lunas hanya dari konfirmasi Midtrans.';

-- ------------------------------------------------------------
-- 3. User tidak boleh lagi membuat pesanan langsung dari app.
--    Kalau masih boleh, user bisa membuat pesanan berstatus
--    processing (= lunas) tanpa membayar.
--    Insert hanya lewat Edge Function (service_role).
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;

REVOKE INSERT, UPDATE, DELETE ON public.orders FROM authenticated, anon;
REVOKE ALL ON SEQUENCE public.orders_id_seq FROM authenticated, anon;

GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.orders_id_seq TO service_role;

-- ------------------------------------------------------------
-- 4. Pembatalan oleh user: hanya pesanan miliknya yang belum dibayar.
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
     AND status = 'pending_payment'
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
