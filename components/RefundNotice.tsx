import Link from "next/link";
import RefundBadge from "@/components/RefundBadge";
import { formatPrice, needsRefund, type OrderRow } from "@/lib/orders";

/** Peringatan pesanan yang uangnya masuk setelah dibatalkan atau kedaluwarsa. */
export default function RefundNotice({ orders }: { orders: OrderRow[] }) {
  const refunds = orders.filter(needsRefund);
  if (refunds.length === 0) return null;

  return (
    <div className="notice-error mb-6">
      <div className="flex flex-wrap items-center gap-2 font-semibold">
        <RefundBadge />
        <span>({refunds.length})</span>
      </div>
      <ul className="mt-3 space-y-1">
        {refunds.map((order) => (
          <li key={order.id}>
            <Link href={`/orders/${order.id}`} className="font-semibold tabular-nums hover:underline">
              #{order.order_code} · {formatPrice(order.total)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
