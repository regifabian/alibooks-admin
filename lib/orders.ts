/** processing = pembayaran sudah dikonfirmasi Midtrans (lunas). */
export type OrderStatus = "pending_payment" | "processing" | "completed" | "cancelled" | "expired";

export type OrderItem = {
  book_id: string;
  title: string;
  author: string;
  price: number;
  quantity: number;
  image_url: string;
};

export type OrderRow = {
  id: number;
  order_code: string;
  user_id: string;
  customer_username: string;
  customer_email: string;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  shipping_address: string;
  status: OrderStatus;
  payment_type: string | null;
  midtrans_transaction_id: string | null;
  midtrans_status: string | null;
  paid_at: string | null;
  payment_expires_at: string | null;
  created_at: string;
  updated_at: string;
};

export const ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "processing",
  "completed",
  "cancelled",
  "expired",
];

export const statusLabel: Record<OrderStatus, string> = {
  pending_payment: "Pending Payment",
  processing: "Processing",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
};

export const statusStyle: Record<OrderStatus, string> = {
  pending_payment: "bg-[#e0ebfb] text-[#1f4b8f]",
  processing: "bg-[#fcefcf] text-[#7a5200]",
  completed: "bg-[#d9f0e0] text-[#1c5c36]",
  cancelled: "bg-[#fbe1de] text-[#97291f]",
  expired: "bg-[#e6eae7] text-[#4c5a52]",
};

/** Warna pekat per status untuk grafik, senada dengan `statusStyle`. */
export const statusColor: Record<OrderStatus, string> = {
  pending_payment: "#3b82f6",
  processing: "#e5a31a",
  completed: "#4fb37a",
  cancelled: "#b8322a",
  expired: "#8e9c94",
};

/** Pesanan yang sudah dibayar. Hanya ini yang dihitung sebagai pendapatan. */
export function isPaidOrder(order: OrderRow) {
  return order.status === "processing" || order.status === "completed";
}

export const REFUND_LABEL = "Dibayar setelah dibatalkan, perlu refund manual";

/**
 * Uang masuk setelah pesanan dibatalkan atau kedaluwarsa. Edge Function tidak
 * mengubah status pesanan ini, hanya mencatat pembayarannya.
 * Tandanya hilang kalau refund dilakukan lewat Midtrans (status jadi refund).
 */
export function needsRefund(order: OrderRow) {
  return (
    (order.status === "cancelled" || order.status === "expired") &&
    order.paid_at !== null &&
    (order.midtrans_status === "settlement" || order.midtrans_status === "capture")
  );
}

const paymentTypeLabels: Record<string, string> = {
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  bank_transfer: "Virtual Account",
  echannel: "Virtual Account (Mandiri)",
  permata: "Virtual Account (Permata)",
  credit_card: "Kartu Kredit/Debit",
  cstore: "Gerai Retail",
};

export function paymentTypeLabel(type: string | null) {
  if (!type) return "-";
  return paymentTypeLabels[type] ?? type.replaceAll("_", " ");
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as string[]).includes(value);
}

/** Link ke halaman Orders dengan filter customer dan/atau status. */
export function ordersHref({
  customer,
  status,
}: {
  customer?: string | null;
  status?: OrderStatus | null;
}) {
  const params = new URLSearchParams();
  if (customer) params.set("customer", customer);
  if (status) params.set("status", status);
  const query = params.toString();
  return query ? `/orders?${query}` : "/orders";
}

export function formatPrice(val: number | string) {
  const num = typeof val === "number" ? val : parseFloat(val) || 0;
  return "Rp " + num.toLocaleString("id-ID");
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(iso: string, withTime = false) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const day = d.getDate().toString().padStart(2, "0");
  const date = `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
  if (!withTime) return date;
  const hh = d.getHours().toString().padStart(2, "0");
  const mm = d.getMinutes().toString().padStart(2, "0");
  return `${date}, ${hh}:${mm}`;
}

export function itemCount(items: OrderItem[]) {
  const qty = (items ?? []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
  return `${qty} ${qty === 1 ? "item" : "items"}`;
}
