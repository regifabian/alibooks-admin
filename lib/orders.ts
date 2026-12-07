export type OrderStatus = "processing" | "completed" | "cancelled";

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
  created_at: string;
  updated_at: string;
};

export const ORDER_STATUSES: OrderStatus[] = ["processing", "completed", "cancelled"];

export const statusLabel: Record<OrderStatus, string> = {
  processing: "Processing",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const statusStyle: Record<OrderStatus, string> = {
  completed: "bg-green-100 text-green-700",
  processing: "bg-yellow-100 text-yellow-700",
  cancelled: "bg-red-100 text-red-500",
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as string[]).includes(value);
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
