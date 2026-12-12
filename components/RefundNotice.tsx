import Link from "next/link";
import { REFUND_LABEL, formatPrice, needsRefund, type OrderRow } from "@/lib/orders";

/** Peringatan pesanan yang uangnya masuk setelah dibatalkan atau kedaluwarsa. */
export default function RefundNotice({ orders }: { orders: OrderRow[] }) {
  const refunds = orders.filter(needsRefund);
  if (refunds.length === 0) return null;

  return (
    <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm mb-6">
      <div className="font-semibold">
        {REFUND_LABEL} ({refunds.length})
      </div>
      <ul className="mt-1 space-y-0.5">
        {refunds.map((order) => (
          <li key={order.id}>
            <Link href={`/orders/${order.id}`} className="hover:underline">
              #{order.order_code} · {formatPrice(order.total)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
