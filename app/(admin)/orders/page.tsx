import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import CompleteOrderButton from "@/components/CompleteOrderButton";
import RefundNotice from "@/components/RefundNotice";
import {
  ORDER_STATUSES,
  REFUND_LABEL,
  formatDate,
  formatPrice,
  isOrderStatus,
  itemCount,
  needsRefund,
  paymentTypeLabel,
  statusLabel,
  statusStyle,
  type OrderRow,
  type OrderStatus,
} from "@/lib/orders";

async function OrdersList({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const rawStatus = (sp.status ?? "").trim().toLowerCase();
  const activeStatus: OrderStatus | null = isOrderStatus(rawStatus) ? rawStatus : null;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  const allOrders = (data as OrderRow[] | null) ?? [];
  const orders = activeStatus
    ? allOrders.filter((o) => o.status === activeStatus)
    : allOrders;

  const counts: Record<string, number> = { all: allOrders.length };
  for (const s of ORDER_STATUSES) {
    counts[s] = allOrders.filter((o) => o.status === s).length;
  }

  const filters: { key: OrderStatus | null; label: string }[] = [
    { key: null, label: "All" },
    ...ORDER_STATUSES.map((s) => ({ key: s, label: statusLabel[s] })),
  ];

  return (
    <>
      <RefundNotice orders={allOrders} />

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-5">
        {filters.map((f) => {
          const active = f.key === activeStatus;
          return (
            <Link
              key={f.label}
              href={f.key ? `/orders?status=${f.key}` : "/orders"}
              className="px-5 py-2 rounded-xl text-sm font-semibold transition-colors"
              style={
                active
                  ? { backgroundColor: "#1a3a2a", color: "white" }
                  : { backgroundColor: "white", color: "#374151", border: "1px solid #e5e7eb" }
              }
            >
              {f.label}
              <span className={active ? "ml-1.5 text-white/70" : "ml-1.5 text-gray-400"}>
                {counts[f.key ?? "all"]}
              </span>
            </Link>
          );
        })}
      </div>

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          Gagal memuat data pesanan: {error.message}
          <div className="mt-2 text-gray-600 text-xs">
            Pastikan skema SQL di{" "}
            <code className="bg-gray-100 px-1 py-0.5 rounded">supabase/migrations/0005_orders.sql</code>{" "}
            dan{" "}
            <code className="bg-gray-100 px-1 py-0.5 rounded">0007_midtrans_payment.sql</code>{" "}
            sudah dijalankan di dashboard Supabase.
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-500 text-sm">
          {activeStatus
            ? `Tidak ada pesanan berstatus ${statusLabel[activeStatus]}.`
            : "Belum ada pesanan dari app."}
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b text-sm text-gray-500">
                <th className="px-6 py-4 text-left font-medium">Order</th>
                <th className="px-6 py-4 text-left font-medium">Customer</th>
                <th className="px-6 py-4 text-left font-medium">Items</th>
                <th className="px-6 py-4 text-left font-medium">Total</th>
                <th className="px-6 py-4 text-left font-medium">Payment</th>
                <th className="px-6 py-4 text-left font-medium">Date</th>
                <th className="px-6 py-4 text-left font-medium">Status</th>
                <th className="px-6 py-4 text-left font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-6 py-5 text-sm">
                    <Link href={`/orders/${order.id}`} className="font-bold text-gray-900 hover:underline">
                      #{order.order_code}
                    </Link>
                  </td>
                  <td className="px-6 py-5 text-gray-700 text-sm">
                    {order.customer_username || order.customer_email}
                  </td>
                  <td className="px-6 py-5 text-gray-700 text-sm">{itemCount(order.items)}</td>
                  <td className="px-6 py-5 text-gray-700 text-sm">{formatPrice(order.total)}</td>
                  <td className="px-6 py-5 text-gray-700 text-sm">
                    {paymentTypeLabel(order.payment_type)}
                    {order.paid_at && (
                      <div className="text-xs text-gray-400">Paid {formatDate(order.paid_at, true)}</div>
                    )}
                  </td>
                  <td className="px-6 py-5 text-gray-700 text-sm">{formatDate(order.created_at)}</td>
                  <td className="px-6 py-5">
                    <span className={`px-4 py-1.5 rounded-full whitespace-nowrap text-xs font-semibold ${statusStyle[order.status]}`}>
                      {statusLabel[order.status]}
                    </span>
                    {needsRefund(order) && (
                      <div className="mt-2 text-xs font-semibold text-red-600">{REFUND_LABEL}</div>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      {order.status === "processing" && (
                        <CompleteOrderButton id={order.id} code={order.order_code} />
                      )}
                      <Link
                        href={`/orders/${order.id}`}
                        className="text-sm font-semibold text-gray-500 hover:text-gray-800"
                      >
                        Detail
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold" style={{ color: "#1a3a2a" }}>Orders</h1>
        <p className="text-gray-500 mt-1">Payments are confirmed by Midtrans. Mark an order as completed once it is done</p>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400 text-sm">
            Memuat data pesanan...
          </div>
        }
      >
        <OrdersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
