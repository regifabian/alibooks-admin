// Membatalkan pesanan yang belum dibayar, termasuk transaksinya di Midtrans.
// Input : { "order_id": 1 }
// Output: { order: <baris orders terbaru> }
import { AppError, handle, json, readBody } from "../_shared/http.ts";
import { expireTransaction, getTransaction } from "../_shared/midtrans.ts";
import { applyTransaction, getOwnOrder, isPaid, markCancelled } from "../_shared/orders.ts";
import { createAdminClient, requireUser } from "../_shared/supabase.ts";

export const handler = handle(async (req) => {
  const db = createAdminClient();
  const user = await requireUser(req, db);
  const order = await getOwnOrder(db, user.id, (await readBody(req)).order_id);
  if (order.status !== "pending_payment") {
    throw new AppError(409, "Pesanan ini sudah tidak bisa dibatalkan.");
  }

  // Jangan batalkan pesanan yang ternyata sudah dibayar (webhook terlambat).
  let tx;
  try {
    tx = await getTransaction(order.order_code);
  } catch (e) {
    console.error(`Cek sebelum batal ${order.order_code} gagal:`, e);
    throw new AppError(502, "Pesanan belum bisa dibatalkan. Coba lagi sebentar lagi.");
  }
  if (tx && isPaid(tx)) {
    await applyTransaction(db, order, tx);
    throw new AppError(409, "Pembayaran sudah diterima, jadi pesanan tidak bisa dibatalkan.");
  }

  // Database diubah lebih dulu, supaya notifikasi "expire" dari Midtrans tidak
  // mendahului dan membuat statusnya jadi expired.
  const cancelled = await markCancelled(db, order.id);
  if (!cancelled) throw new AppError(409, "Pesanan ini sudah tidak bisa dibatalkan.");

  // Gagal di sini tidak membatalkan proses: kalau transaksinya tetap dibayar,
  // webhook mencatatnya dan admin melihat tanda perlu refund.
  try {
    if (!await expireTransaction(order.order_code)) {
      console.warn(`Transaksi ${order.order_code} tidak bisa di-expire (mungkin belum dibuat).`);
    }
  } catch (e) {
    console.warn(`Expire ${order.order_code} gagal:`, e);
  }
  return json({ order: cancelled });
});

if (import.meta.main) Deno.serve(handler);
