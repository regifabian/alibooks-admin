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
    <div className="bg-white rounded-2xl shadow-sm p-6 mb-5 flex flex-wrap items-center gap-x-10 gap-y-4">
      <div className="flex items-center gap-4 min-w-0">
        <CustomerAvatar src={customer.avatar_url} name={name} />
        <div className="min-w-0">
          <div className="font-bold text-gray-900 truncate">{name}</div>
          <div className="text-sm text-gray-500 truncate">{customer.email}</div>
        </div>
      </div>

      <div className="text-sm">
        <div className="text-gray-500 text-xs">Total Orders</div>
        <div className="font-semibold text-gray-900">{orders.length}</div>
      </div>
      <div className="text-sm">
        <div className="text-gray-500 text-xs">Total Paid</div>
        <div className="font-semibold text-gray-900">{formatPrice(totalPaid)}</div>
      </div>
      <div className="text-sm">
        <div className="text-gray-500 text-xs">Last Order</div>
        <div className="font-semibold text-gray-900">
          {lastOrder ? formatDate(lastOrder.created_at) : "-"}
        </div>
      </div>

      <Link
        href={clearHref}
        className="ml-auto rounded-xl border px-4 py-2 text-sm font-semibold transition-colors hover:bg-green-50"
        style={{ borderColor: "#1a3a2a", color: "#1a3a2a" }}
      >
        Tampilkan semua customer
      </Link>
    </div>
  );
}
