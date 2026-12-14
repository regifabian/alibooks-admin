import Link from "next/link";
import CustomerAvatar from "@/components/CustomerAvatar";
import type { CustomerOption } from "@/lib/customers";
import { formatDate, formatPrice, isPaidOrder, type OrderRow } from "@/lib/orders";

/** Ringkasan satu customer. `orders` berisi semua pesanannya, terbaru di depan. */
export default function CustomerSummary({
  customer,
  orders,
  clearHref,
}: {
  customer: CustomerOption;
  orders: OrderRow[];
  clearHref: string;
}) {
  const totalPaid = orders
    .filter(isPaidOrder)
    .reduce((sum, order) => sum + Number(order.total), 0);
  const lastOrder = orders[0];
  const name = customer.username || customer.email;

  return (
    <div className="card mb-6 flex p-6 flex-wrap items-center gap-x-10 gap-y-4">
      <div className="flex items-center gap-4 min-w-0">
        <CustomerAvatar src={customer.avatar_url} name={name} />
        <div className="min-w-0">
          <div className="truncate text-base font-bold">{name}</div>
          <div className="truncate text-sm text-sage">{customer.email}</div>
        </div>
      </div>

      <div className="text-sm">
        <div className="text-xs text-sage">Total Orders</div>
        <div className="font-bold tabular-nums">{orders.length}</div>
      </div>
      <div className="text-sm">
        <div className="text-xs text-sage">Total Paid</div>
        <div className="font-bold tabular-nums">{formatPrice(totalPaid)}</div>
      </div>
      <div className="text-sm">
        <div className="text-xs text-sage">Last Order</div>
        <div className="font-bold tabular-nums">
          {lastOrder ? formatDate(lastOrder.created_at) : "-"}
        </div>
      </div>

      <Link
        href={clearHref}
        className="btn btn-soft md:ml-auto"
      >
        Tampilkan semua customer
      </Link>
    </div>
  );
}
