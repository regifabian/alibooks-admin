import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import CompleteOrderButton from "@/components/CompleteOrderButton";
import CustomerFilter from "@/components/CustomerFilter";
import CustomerSummary from "@/components/CustomerSummary";
import PageHeader from "@/components/PageHeader";
import RefundBadge from "@/components/RefundBadge";
import RefundNotice from "@/components/RefundNotice";
import StatusBadge from "@/components/StatusBadge";
import type { CustomerOption } from "@/lib/customers";
import {
  ORDER_STATUSES,
  formatDate,
  formatPrice,
  isOrderStatus,
  itemCount,
  needsRefund,
  ordersHref,
  paymentTypeLabel,
  statusLabel,
  type OrderRow,
  type OrderStatus,
} from "@/lib/orders";

type OrdersSearchParams = Promise<{
  status?: string | string[];
  customer?: string | string[];
}>;

/** Nilai pertama kalau parameter yang sama ditulis lebih dari sekali di URL. */
function firstParam(value: string | string[] | undefined) {
  return ((Array.isArray(value) ? value[0] : value) ?? "").trim();
}

// Di bawah 84rem (1344px) kolom tidak muat sebaris, jadi tiap pesanan menjadi
// card dengan label di atas setiap nilainya.
const ROW_GRID = "min-[84rem]:grid min-[84rem]:items-center min-[84rem]:gap-x-3";
const COLUMNS =
  "min-[84rem]:grid-cols-[1.35fr_1fr_.6fr_.95fr_1.35fr_.95fr_1.3fr_9.5rem]";
// Tanpa kolom Customer
const COLUMNS_SINGLE_CUSTOMER =
  "min-[84rem]:grid-cols-[1.35fr_.6fr_.95fr_1.35fr_.95fr_1.3fr_9.5rem]";

/** Satu nilai di baris pesanan. Labelnya hanya terlihat saat tampil sebagai card. */
function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-0.5 text-xs text-sage min-[84rem]:sr-only">{label}</div>
      {children}
    </div>
  );
}

async function OrdersList({ searchParams }: { searchParams: OrdersSearchParams }) {
  const sp = await searchParams;
  const rawStatus = firstParam(sp.status).toLowerCase();
  const rawCustomer = firstParam(sp.customer).toLowerCase();
  const activeStatus: OrderStatus | null = isOrderStatus(rawStatus) ? rawStatus : null;

  const supabase = createAdminClient();
  const [customersResult, orderUsersResult] = await Promise.all([
    supabase.from("customers").select("id, username, email, avatar_url"),
    supabase.from("orders").select("user_id"),
  ]);

  // Jumlah pesanan per customer (semua status) untuk dropdown.
  const orderCounts: Record<string, number> = {};
  for (const row of (orderUsersResult.data as { user_id: string }[] | null) ?? []) {
    orderCounts[row.user_id] = (orderCounts[row.user_id] ?? 0) + 1;
  }

  // Pesanan terbanyak di atas, jadi customer tanpa pesanan ada di paling bawah.
  const customers = ((customersResult.data as Omit<CustomerOption, "orderCount">[] | null) ?? [])
    .map((c): CustomerOption => ({ ...c, orderCount: orderCounts[c.id] ?? 0 }))
    .sort(
      (a, b) =>
        b.orderCount - a.orderCount ||
        (a.username || a.email).localeCompare(b.username || b.email)
    );

  // Id dari URL hanya dipakai kalau cocok dengan customer yang ada.
  const customer = customers.find((c) => c.id === rawCustomer) ?? null;

  let ordersQuery = supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (customer) ordersQuery = ordersQuery.eq("user_id", customer.id);
  const { data, error } = await ordersQuery;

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

      <CustomerFilter
        customers={customers}
        selectedId={customer?.id ?? null}
        status={activeStatus}
      />

      {customersResult.error ? (
        <p className="mb-4 text-sm text-[#97291f]">
          Gagal memuat daftar customer: {customersResult.error.message}. Menampilkan semua pesanan.
        </p>
      ) : (
        rawCustomer &&
        !customer && (
          <p className="mb-4 text-sm text-[#7a5200]">
            Customer tidak ditemukan. Menampilkan semua pesanan.
          </p>
        )
      )}

      {customer && !error && (
        <CustomerSummary
          customer={customer}
          orders={allOrders}
          clearHref={ordersHref({ status: activeStatus })}
        />
      )}

      {/* Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-2.5">
        {filters.map((f) => {
          const active = f.key === activeStatus;
          return (
            <Link
              key={f.label}
              href={ordersHref({ customer: customer?.id, status: f.key })}
              aria-current={active ? "true" : undefined}
              className="filter-pill px-5 py-2.5 text-sm"
            >
              {f.label}
              <span
                className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs tabular-nums ${
                  active ? "bg-white/20" : "bg-page text-sage"
                }`}
              >
                {counts[f.key ?? "all"]}
              </span>
            </Link>
          );
        })}
      </div>

      {error ? (
        <div className="notice-error">
          Gagal memuat data pesanan: {error.message}
          <div className="mt-2 text-xs">
            Pastikan skema SQL di{" "}
            <code className="rounded bg-white/70 px-1 py-0.5">supabase/migrations/0005_orders.sql</code>{" "}
            dan{" "}
            <code className="rounded bg-white/70 px-1 py-0.5">0007_midtrans_payment.sql</code>{" "}
            sudah dijalankan di dashboard Supabase.
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="card card-message">
          {activeStatus
            ? `Tidak ada pesanan berstatus ${statusLabel[activeStatus]}${customer ? " dari customer ini" : ""}.`
            : customer
              ? "Customer ini belum punya pesanan."
              : "Belum ada pesanan dari app."}
        </div>
      ) : (
        <>
          <div
            aria-hidden="true"
            className={`hidden px-5 pb-2 text-xs font-semibold text-sage ${ROW_GRID} ${customer ? COLUMNS_SINGLE_CUSTOMER : COLUMNS}`}
          >
            <span>Order</span>
            {/* Saat difilter per customer, isi kolom ini sama semua dan sudah ada di ringkasan. */}
            {!customer && <span>Customer</span>}
            <span>Items</span>
            <span>Total</span>
            <span>Payment</span>
            <span>Date</span>
            <span>Status</span>
            <span className="text-right">Action</span>
          </div>
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li
                key={order.id}
                className={`card grid grid-cols-2 gap-4 px-5 py-4 text-sm tabular-nums transition-shadow duration-200 hover:shadow-float sm:grid-cols-4 ${ROW_GRID} ${customer ? COLUMNS_SINGLE_CUSTOMER : COLUMNS}`}
              >
                <Cell label="Order">
                  <Link href={`/orders/${order.id}`} className="font-bold whitespace-nowrap hover:underline">
                    #{order.order_code}
                  </Link>
                </Cell>
                {!customer && (
                  <Cell label="Customer">
                    <Link
                      href={ordersHref({ customer: order.user_id, status: activeStatus })}
                      className="block truncate hover:underline"
                    >
                      {order.customer_username || order.customer_email}
                    </Link>
                  </Cell>
                )}
                <Cell label="Items">{itemCount(order.items)}</Cell>
                <Cell label="Total">
                  <span className="font-semibold">{formatPrice(order.total)}</span>
                </Cell>
                <Cell label="Payment">
                  {paymentTypeLabel(order.payment_type)}
                  {order.paid_at && (
                    <div className="text-xs text-sage">Paid {formatDate(order.paid_at, true)}</div>
                  )}
                </Cell>
                <Cell label="Date">{formatDate(order.created_at)}</Cell>
                <Cell label="Status">
                  <StatusBadge status={order.status} />
                </Cell>
                <div className="flex items-end justify-end gap-2 max-sm:col-span-full min-[84rem]:items-center">
                  {order.status === "processing" && (
                    <CompleteOrderButton id={order.id} code={order.order_code} />
                  )}
                  <Link href={`/orders/${order.id}`} className="btn btn-sm btn-soft">
                    Detail
                  </Link>
                </div>
                {needsRefund(order) && (
                  <div className="col-span-full">
                    <RefundBadge />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export default function OrdersPage({ searchParams }: { searchParams: OrdersSearchParams }) {
  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle="Payments are confirmed by Midtrans. Mark an order as completed once it is done"
      />

      <Suspense
        fallback={
          <div className="card card-message">
            Memuat data pesanan...
          </div>
        }
      >
        <OrdersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
