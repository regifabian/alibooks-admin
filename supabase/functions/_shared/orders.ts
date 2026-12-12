// Menerapkan status Midtrans ke tabel orders.
// Dipakai bersama oleh midtrans-webhook, check-payment, dan cancel-payment.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { AppError } from "./http.ts";
import { getTransaction, type MidtransTransaction } from "./midtrans.ts";

export type OrderStatus = "pending_payment" | "processing" | "completed" | "cancelled" | "expired";

export type Order = {
  id: number;
  order_code: string;
  user_id: string;
  total: number | string;
  status: OrderStatus;
  payment_expires_at: string | null;
  [column: string]: unknown;
};

/** Uang sudah diterima menurut Midtrans. */
export function isPaid(tx: MidtransTransaction): boolean {
  return tx.transaction_status === "settlement" ||
    (tx.transaction_status === "capture" && tx.fraud_status === "accept");
}

/** Petakan transaction_status Midtrans ke status pesanan. */
export function mapStatus(tx: MidtransTransaction): OrderStatus {
  if (isPaid(tx)) return "processing";
  switch (tx.transaction_status) {
    case "expire":
      return "expired";
    case "cancel":
    case "failure":
      return "cancelled";
    default:
      // pending, deny, authorize, capture yang masih ditinjau, dan lainnya.
      // deny = satu percobaan bayar ditolak; user masih bisa mencoba lagi di
      // halaman Snap yang sama sampai batas waktunya habis.
      return "pending_payment";
  }
}

/** Waktu dari Midtrans ("2026-12-12 10:00:00") selalu WIB. */
function paidAt(tx: MidtransTransaction): string {
  const raw = tx.settlement_time ?? tx.transaction_time;
  const date = raw ? new Date(`${raw.replace(" ", "T")}+07:00`) : new Date();
  return (isNaN(date.getTime()) ? new Date() : date).toISOString();
}

/** Update pesanan hanya kalau statusnya masih salah satu dari [from]. */
async function updateIf(
  db: SupabaseClient,
  id: number,
  from: OrderStatus[],
  values: Record<string, unknown>,
): Promise<Order | null> {
  const { data, error } = await db.from("orders").update(values)
    .eq("id", id).in("status", from).select("*").maybeSingle();
  if (error) throw new Error(`Gagal update orders: ${error.message}`);
  return data;
}

async function getOrder(db: SupabaseClient, id: number): Promise<Order> {
  const { data, error } = await db.from("orders").select("*").eq("id", id).single();
  if (error) throw new Error(`Gagal membaca orders: ${error.message}`);
  return data;
}

/** Ambil pesanan milik user. Pesanan orang lain dianggap tidak ada. */
export async function getOwnOrder(
  db: SupabaseClient,
  userId: string,
  orderId: unknown,
): Promise<Order> {
  const id = Number(orderId);
  if (!Number.isSafeInteger(id) || id <= 0) throw new AppError(400, "Nomor pesanan tidak valid.");
  const { data, error } = await db.from("orders").select("*")
    .eq("id", id).eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`Gagal membaca orders: ${error.message}`);
  if (!data) throw new AppError(404, "Pesanan tidak ditemukan.");
  return data;
}

/** Ubah pesanan jadi cancelled kalau belum dibayar. null = status sudah berubah. */
export function markCancelled(db: SupabaseClient, id: number): Promise<Order | null> {
  return updateIf(db, id, ["pending_payment"], { status: "cancelled" });
}

/**
 * Terapkan hasil API status Midtrans ke pesanan. Aman dipanggil berkali-kali.
 *
 * Pesanan yang sudah cancelled/expired tetapi ternyata dibayar TIDAK diubah
 * statusnya. Data pembayarannya dicatat (paid_at terisi) supaya admin melihat
 * tanda "Dibayar setelah dibatalkan, perlu refund manual".
 */
export async function applyTransaction(
  db: SupabaseClient,
  order: Order,
  tx: MidtransTransaction,
): Promise<Order> {
  const paid = isPaid(tx);
  const info = {
    midtrans_status: tx.transaction_status,
    midtrans_transaction_id: tx.transaction_id ?? null,
    payment_type: tx.payment_type ?? null,
  };
  let current = order;

  if (current.status === "pending_payment") {
    let values: Record<string, unknown> = { ...info, status: mapStatus(tx) };
    if (paid) values.paid_at = paidAt(tx);
    if (paid && Number(tx.gross_amount) !== Number(current.total)) {
      console.warn(`PERINGATAN: nominal ${order.order_code} tidak cocok. ` +
        `Midtrans ${tx.gross_amount}, pesanan ${current.total}. Tidak ditandai lunas.`);
      values = info;
    }
    const updated = await updateIf(db, current.id, ["pending_payment"], values);
    if (updated) return updated;
    // Status berubah di tengah proses (misalnya baru saja dibatalkan).
    current = await getOrder(db, current.id);
  }

  if (current.status === "cancelled" || current.status === "expired") {
    if (paid) {
      console.warn(`PERINGATAN: ${order.order_code} dibayar setelah ${current.status}. Perlu refund manual.`);
      return await updateIf(db, current.id, ["cancelled", "expired"], { ...info, paid_at: paidAt(tx) }) ??
        current;
    }
    // Refund lewat Midtrans: catat supaya tanda di admin hilang.
    if (tx.transaction_status === "refund") {
      return await updateIf(db, current.id, ["cancelled", "expired"], info) ?? current;
    }
  }
  return current;
}

/** Cocokkan pesanan pending dengan Midtrans. */
export async function syncOrder(db: SupabaseClient, order: Order): Promise<Order> {
  const tx = await getTransaction(order.order_code);
  if (tx) order = await applyTransaction(db, order, tx);
  if (tx && tx.transaction_status !== "deny") return order;

  // Tidak ada transaksi yang menunggu dibayar: user tidak memilih metode bayar,
  // atau percobaan terakhirnya ditolak. Midtrans tidak mengirim notifikasi
  // expire untuk kasus ini, jadi batas waktunya dicek di sini. Jeda 1 menit
  // memberi ruang untuk selisih jam server.
  const deadline = order.payment_expires_at ? Date.parse(order.payment_expires_at) : NaN;
  if (order.status === "pending_payment" && Date.now() > deadline + 60_000) {
    return await updateIf(db, order.id, ["pending_payment"], { status: "expired" }) ??
      await getOrder(db, order.id);
  }
  return order;
}
