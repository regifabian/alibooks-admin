// Akses API Midtrans (mode Sandbox).
// Dokumentasi: https://docs.midtrans.com/reference/backend-integration

const SNAP_URL = "https://app.sandbox.midtrans.com/snap/v1/transactions";
const API_URL = "https://api.sandbox.midtrans.com/v2";

/** Bagian response status transaksi yang dipakai di project ini. */
export type MidtransTransaction = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  transaction_status: string;
  transaction_id?: string;
  payment_type?: string;
  fraud_status?: string;
  transaction_time?: string;
  settlement_time?: string;
};

function requestHeaders() {
  const serverKey = Deno.env.get("MIDTRANS_SERVER_KEY");
  if (!serverKey) throw new Error("Secret MIDTRANS_SERVER_KEY belum diatur.");
  return {
    // Basic Auth: username = server key, password kosong.
    Authorization: `Basic ${btoa(`${serverKey}:`)}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

/** Buat transaksi Snap. Melempar error kalau ditolak Midtrans. */
export async function createSnapTransaction(
  payload: Record<string, unknown>,
): Promise<{ token: string; redirect_url: string }> {
  const res = await fetch(SNAP_URL, {
    method: "POST",
    headers: requestHeaders(),
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.token || !body.redirect_url) {
    throw new Error(`Snap HTTP ${res.status}: ${JSON.stringify(body.error_messages ?? null)}`);
  }
  return body;
}

/**
 * Status transaksi menurut Midtrans (sumber kebenaran).
 * Mengembalikan null kalau transaksinya belum ada, misalnya user belum
 * memilih metode pembayaran di halaman Snap.
 */
export async function getTransaction(orderCode: string): Promise<MidtransTransaction | null> {
  const res = await fetch(`${API_URL}/${encodeURIComponent(orderCode)}/status`, {
    headers: requestHeaders(),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await res.json().catch(() => ({}));
  // Midtrans bisa membalas HTTP 200 dengan status_code 404 di dalam body.
  if (res.status === 404 || String(body.status_code) === "404") return null;
  if (!res.ok || !body.transaction_status) {
    throw new Error(`Status Midtrans HTTP ${res.status}, status_code ${body.status_code}`);
  }
  if (body.order_id !== orderCode) throw new Error("order_id dari Midtrans tidak cocok.");
  return body;
}

/** Matikan transaksi yang belum dibayar. Mengembalikan false kalau tidak bisa. */
export async function expireTransaction(orderCode: string): Promise<boolean> {
  const res = await fetch(`${API_URL}/${encodeURIComponent(orderCode)}/expire`, {
    method: "POST",
    headers: requestHeaders(),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await res.json().catch(() => ({}));
  // Sukses ditandai status_code 407 ("transaction has expired").
  return ["200", "407"].includes(String(body.status_code));
}

/**
 * Verifikasi signature_key notifikasi:
 * SHA512(order_id + status_code + gross_amount + Signature Secret Key).
 * Sejak 28 Oktober 2026 memakai Signature Secret Key, bukan Server Key.
 * https://docs.midtrans.com/docs/access-keys
 */
export async function isValidSignature(body: Record<string, unknown>): Promise<boolean> {
  const secret = Deno.env.get("MIDTRANS_SIGNATURE_SECRET");
  if (!secret) throw new Error("Secret MIDTRANS_SIGNATURE_SECRET belum diatur.");

  const { order_id, status_code, gross_amount, signature_key } = body;
  if (![order_id, status_code, gross_amount, signature_key].every((v) => typeof v === "string")) {
    return false;
  }

  const bytes = new TextEncoder().encode(`${order_id}${status_code}${gross_amount}${secret}`);
  const digest = await crypto.subtle.digest("SHA-512", bytes);
  const expected = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");

  // Bandingkan semua karakter supaya lama prosesnya tidak membocorkan isi signature.
  const received = (signature_key as string).toLowerCase();
  if (received.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  return diff === 0;
}
