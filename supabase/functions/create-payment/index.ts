// Membuat pesanan + transaksi Midtrans Snap.
// Input : { "items": [{ "book_id": "1", "quantity": 1 }] }
// Output: { order_id, order_code, total, payment_url, payment_token, order }
//         order = baris orders lengkap, supaya app tidak perlu membaca ulang
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { AppError, handle, json, readBody } from "../_shared/http.ts";
import { createSnapTransaction } from "../_shared/midtrans.ts";
import { markCancelled, type Order } from "../_shared/orders.ts";
import { createAdminClient, requireUser } from "../_shared/supabase.ts";

const DELIVERY_FEE = 12000; // sama dengan deliveryFee di cart_provider.dart
const EXPIRY_MINUTES = 60;
const MAX_QUANTITY = 99;
const MAX_TITLES = 50;

type BookRow = { id: number; title: string; author: string; price: number | string; image_url: string };

/** Validasi items. Buku yang sama digabung jumlahnya. */
function parseItems(raw: unknown): Map<string, number> {
  if (!Array.isArray(raw) || raw.length === 0) throw new AppError(400, "Keranjang masih kosong.");
  const quantities = new Map<string, number>();
  for (const item of raw) {
    const id = String(item?.book_id ?? "");
    const quantity = item?.quantity;
    // Id buku di database selalu angka. Buku contoh di app tidak bisa dibeli.
    if (!/^\d{1,15}$/.test(id)) {
      throw new AppError(400, "Ada buku yang tidak tersedia. Hapus dari keranjang lalu coba lagi.");
    }
    const total = (quantities.get(id) ?? 0) + (Number.isInteger(quantity) && quantity >= 1 ? quantity : NaN);
    if (!(total <= MAX_QUANTITY)) {
      throw new AppError(400, `Jumlah tiap buku harus 1 sampai ${MAX_QUANTITY}.`);
    }
    quantities.set(id, total);
  }
  if (quantities.size > MAX_TITLES) throw new AppError(400, `Maksimal ${MAX_TITLES} judul per pesanan.`);
  return quantities;
}

/** Tanggal & jam WIB, format "YYYY-MM-DD HH:mm:ss". */
function wib(date: Date): string {
  return new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
}

/** Kode pesanan, mis. AB-261212-4821. */
function generateOrderCode(now: Date): string {
  const day = wib(now).slice(2, 10).replaceAll("-", "");
  const random = 1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000;
  return `AB-${day}-${random}`;
}

/** Simpan pesanan. Kalau kode pesanan bentrok, coba lagi dengan kode baru. */
async function insertOrder(db: SupabaseClient, now: Date, values: Record<string, unknown>): Promise<Order> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await db.from("orders")
      .insert({ ...values, order_code: generateOrderCode(now) }).select("*").single();
    if (!error) return data;
    if (error.code !== "23505") throw new Error(`Gagal menyimpan pesanan: ${error.message}`);
  }
  throw new Error("Gagal membuat kode pesanan yang unik.");
}

export const handler = handle(async (req) => {
  const db = createAdminClient();
  const user = await requireUser(req, db);
  const quantities = parseItems((await readBody(req)).items);

  const [booksRes, addressRes, customerRes] = await Promise.all([
    db.from("books").select("id, title, author, price, image_url").in("id", [...quantities.keys()]),
    db.from("addresses").select("*").eq("user_id", user.id)
      .order("is_default", { ascending: false }).order("created_at", { ascending: true })
      .limit(1).maybeSingle(),
    db.from("customers").select("username, email").eq("id", user.id).maybeSingle(),
  ]);
  const readError = booksRes.error ?? addressRes.error ?? customerRes.error;
  if (readError) throw new Error(`Gagal membaca data checkout: ${readError.message}`);

  const books = new Map((booksRes.data as BookRow[]).map((b) => [String(b.id), b]));
  // Harga selalu dari database, bukan dari app.
  const items = [...quantities].map(([id, quantity]) => {
    const book = books.get(id);
    if (!book) throw new AppError(400, "Ada buku yang tidak tersedia. Hapus dari keranjang lalu coba lagi.");
    return {
      book_id: id,
      title: book.title,
      author: book.author,
      price: Math.round(Number(book.price)),
      quantity,
      image_url: book.image_url,
    };
  });

  const a = addressRes.data;
  if (!a) throw new AppError(400, "Tambahkan alamat pengiriman terlebih dahulu.");
  // Format sama dengan AddressModel.fullAddress di app.
  const shippingAddress = `${a.recipient_name} (${a.phone})\n${a.street}, Desa ${a.village} ` +
    `RT ${a.rt} RW ${a.rw}, Kec. ${a.district}, Kab. ${a.regency}, Prov. ${a.province}`;

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const total = subtotal + DELIVERY_FEE;
  const username = customerRes.data?.username ?? "";
  const email = customerRes.data?.email || user.email || "";
  const now = new Date();

  const order = await insertOrder(db, now, {
    user_id: user.id,
    customer_username: username,
    customer_email: email,
    items,
    subtotal,
    delivery_fee: DELIVERY_FEE,
    total,
    shipping_address: shippingAddress,
    status: "pending_payment",
  });

  try {
    const snap = await createSnapTransaction({
      transaction_details: { order_id: order.order_code, gross_amount: total },
      item_details: [
        // Midtrans membatasi nama item 50 karakter.
        ...items.map((i) => ({
          id: i.book_id,
          name: i.title.slice(0, 50) || "Buku",
          price: i.price,
          quantity: i.quantity,
        })),
        { id: "ONGKIR", name: "Ongkos kirim", price: DELIVERY_FEE, quantity: 1 },
      ],
      customer_details: {
        first_name: username || "Customer",
        ...(email ? { email } : {}),
        ...(a.phone ? { phone: a.phone } : {}),
      },
      expiry: { start_time: `${wib(now)} +0700`, unit: "minute", duration: EXPIRY_MINUTES },
    });

    const { data: saved, error } = await db.from("orders").update({
      payment_token: snap.token,
      payment_url: snap.redirect_url,
      payment_expires_at: new Date(now.getTime() + EXPIRY_MINUTES * 60_000).toISOString(),
    }).eq("id", order.id).select("*").single();
    if (error) throw new Error(`Gagal menyimpan data pembayaran: ${error.message}`);

    return json({
      order_id: order.id,
      order_code: order.order_code,
      total,
      payment_url: snap.redirect_url,
      payment_token: snap.token,
      order: saved,
    });
  } catch (e) {
    console.error(`Pembayaran ${order.order_code} gagal dibuat:`, e);
    await markCancelled(db, order.id);
    throw new AppError(502, "Pembayaran gagal dibuat. Coba lagi sebentar lagi.");
  }
});

if (import.meta.main) Deno.serve(handler);
