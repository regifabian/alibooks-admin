// Cek status pembayaran langsung ke Midtrans. Cadangan kalau webhook terlambat.
// Input : { "order_id": 1 }
// Output: { order: <baris orders terbaru> }
import { AppError, handle, json, readBody } from "../_shared/http.ts";
import { getOwnOrder, syncOrder } from "../_shared/orders.ts";
import { createAdminClient, requireUser } from "../_shared/supabase.ts";

export const handler = handle(async (req) => {
  const db = createAdminClient();
  const user = await requireUser(req, db);
  const order = await getOwnOrder(db, user.id, (await readBody(req)).order_id);
  if (order.status !== "pending_payment") return json({ order });

  try {
    return json({ order: await syncOrder(db, order) });
  } catch (e) {
    console.error(`Cek pembayaran ${order.order_code} gagal:`, e);
    throw new AppError(502, "Status pembayaran belum bisa dicek. Coba lagi sebentar lagi.");
  }
});

if (import.meta.main) Deno.serve(handler);
