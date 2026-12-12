// Menerima HTTP notification dari Midtrans. Tanpa JWT (deploy --no-verify-jwt),
// keamanannya dari signature_key + cek ulang ke API status Midtrans.
import { handle, json, readBody } from "../_shared/http.ts";
import { getTransaction, isValidSignature } from "../_shared/midtrans.ts";
import { applyTransaction } from "../_shared/orders.ts";
import { createAdminClient } from "../_shared/supabase.ts";

// Error tak terduga (Midtrans/database gangguan) dibalas 500 oleh handle(),
// supaya Midtrans mengirim ulang notifikasinya.
export const handler = handle(async (req) => {
  const body = await readBody(req);
  if (!await isValidSignature(body)) return json({ error: "Signature tidak valid." }, 403);

  const orderCode = body.order_id as string;
  const db = createAdminClient();
  const { data: order, error } = await db.from("orders").select("*")
    .eq("order_code", orderCode).maybeSingle();
  if (error) throw new Error(`Gagal membaca orders: ${error.message}`);
  if (!order) {
    // Misalnya notifikasi uji coba dari Midtrans Dashboard.
    console.warn(`Notifikasi untuk pesanan yang tidak dikenal: ${orderCode}`);
    return json({ message: "Pesanan tidak dikenal, diabaikan." });
  }

  // Isi body tidak dipercaya. Yang dipakai hanya hasil API status Midtrans.
  const tx = await getTransaction(orderCode);
  if (!tx) {
    console.warn(`Transaksi ${orderCode} tidak ditemukan di Midtrans.`);
    return json({ message: "Transaksi tidak ditemukan, diabaikan." });
  }
  await applyTransaction(db, order, tx);
  return json({ message: "OK" });
});

if (import.meta.main) Deno.serve(handler);
