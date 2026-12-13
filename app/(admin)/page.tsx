import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import RefundNotice from "@/components/RefundNotice";
import {
  ORDER_STATUSES,
  formatDate,
  formatPrice,
  isPaidOrder,
  statusLabel,
  statusStyle,
  type OrderRow,
  type OrderStatus,
} from "@/lib/orders";

const BRAND = "#1a3a2a";
const TIME_ZONE = "Asia/Jakarta";

/** Warna bar per status — sama dengan badge status di halaman Orders. */
const statusBarColor: Record<OrderStatus, string> = {
  pending_payment: "#3b82f6",
  processing: "#eab308",
  completed: "#16a34a",
  cancelled: "#ef4444",
  expired: "#9ca3af",
};

/** Kunci tanggal (YYYY-MM-DD) dalam zona waktu WIB. */
function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

function compactRupiah(n: number) {
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (n >= 1_000) return `Rp ${Math.round(n / 1_000).toLocaleString("id-ID")} rb`;
  return formatPrice(n);
}

function StatCard({
  label,
  value,
  hint,
  href,
  highlight = false,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  href?: string;
  highlight?: boolean;
  icon: React.ReactNode;
}) {
  const body = (
    <div
      className={`bg-white rounded-2xl p-5 flex items-center gap-4 shadow-sm h-full transition-shadow ${
        href ? "hover:shadow-md" : ""
      } ${highlight ? "ring-2 ring-yellow-400" : ""}`}
    >
      <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: BRAND }}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-sm text-gray-500">{label}</div>
        <div className="text-2xl font-bold truncate" style={{ color: BRAND }}>{value}</div>
        {hint && <div className="text-xs text-gray-400 truncate">{hint}</div>}
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

const icons = {
  revenue: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),
  orders: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  pending: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  customers: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  books: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  ),
};

function Card({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col ${className}`}>
      <div className="px-6 py-4 border-b flex items-center justify-between">
        <h2 className="text-lg font-bold" style={{ color: BRAND }}>{title}</h2>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="px-6 py-10 text-center text-sm text-gray-400">{text}</div>;
}

async function DashboardContent() {
  const supabase = createAdminClient();

  const [booksRes, customersRes, ordersRes, categoriesRes] = await Promise.all([
    supabase.from("books").select("id, title, author, category, image_url"),
    supabase.from("customers").select("id, created_at"),
    supabase.from("orders").select("*").order("created_at", { ascending: false }),
    supabase.from("categories").select("name").order("sort_order", { ascending: true }),
  ]);

  const errors = [booksRes.error, customersRes.error, ordersRes.error, categoriesRes.error]
    .filter(Boolean)
    .map((e) => e!.message);

  const books = (booksRes.data as { id: number; title: string; author: string; category: string; image_url: string }[] | null) ?? [];
  const customers = (customersRes.data as { id: string; created_at: string }[] | null) ?? [];
  const orders = (ordersRes.data as OrderRow[] | null) ?? [];
  const categoryNames = ((categoriesRes.data as { name: string }[] | null) ?? []).map((c) => c.name);

  // ── Ringkasan order ────────────────────────────────────────────────
  const statusCount: Record<OrderStatus, number> = {
    pending_payment: 0,
    processing: 0,
    completed: 0,
    cancelled: 0,
    expired: 0,
  };
  for (const o of orders) statusCount[o.status] += 1;

  // Pendapatan hanya dari pesanan yang sudah dibayar (processing + completed).
  const paidOrders = orders.filter(isPaidOrder);
  const revenue = paidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const processingValue = orders
    .filter((o) => o.status === "processing")
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  // ── Order 7 hari terakhir (hanya yang sudah dibayar) ────────
  const now = new Date();
  const todayKey = dayKey(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 24 * 60 * 60 * 1000);
    return {
      key: dayKey(d),
      label: d.toLocaleDateString("id-ID", { weekday: "short", timeZone: TIME_ZONE }),
      date: d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", timeZone: TIME_ZONE }),
      count: 0,
      value: 0,
    };
  });
  const dayIndex = new Map(days.map((d, i) => [d.key, i]));
  for (const o of paidOrders) {
    const i = dayIndex.get(dayKey(new Date(o.created_at)));
    if (i === undefined) continue;
    days[i].count += 1;
    days[i].value += Number(o.total || 0);
  }
  const maxDay = Math.max(...days.map((d) => d.count), 1);
  const weekOrders = days.reduce((s, d) => s + d.count, 0);
  const todayOrders = days.find((d) => d.key === todayKey)?.count ?? 0;

  // ── Buku per kategori ──────────────────────────────────────────────
  const categoriesCount: Record<string, number> = {};
  for (const name of categoryNames) categoriesCount[name] = 0;
  for (const b of books) {
    const cat = b.category || "Uncategorized";
    categoriesCount[cat] = (categoriesCount[cat] ?? 0) + 1;
  }
  const catEntries = Object.entries(categoriesCount);
  const maxCat = Math.max(...catEntries.map(([, c]) => c), 1);

  // ── Customer baru 7 hari terakhir ──────────────────────────────────
  const weekStart = days[0].key;
  const newCustomers = customers.filter((c) => dayKey(new Date(c.created_at)) >= weekStart).length;

  const recentOrders = orders.slice(0, 6);

  return (
    <>
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm mb-6">
          Sebagian data gagal dimuat: {errors.join("; ")}
        </div>
      )}

      <RefundNotice orders={orders} />

      {/* Stat cards */}
      <div className="grid grid-cols-5 gap-5 mb-6">
        <StatCard
          label="Revenue"
          value={compactRupiah(revenue)}
          hint={`${paidOrders.length} paid orders`}
          icon={icons.revenue}
        />
        <StatCard
          label="Total Orders"
          value={orders.length.toString()}
          hint={`${todayOrders} paid today · ${weekOrders} this week`}
          href="/orders"
          icon={icons.orders}
        />
        <StatCard
          label="Need Action"
          value={statusCount.processing.toString()}
          hint={statusCount.processing > 0 ? `${compactRupiah(processingValue)} to process` : "All caught up"}
          href="/orders?status=processing"
          highlight={statusCount.processing > 0}
          icon={icons.pending}
        />
        <StatCard
          label="Customers"
          value={customers.length.toString()}
          hint={`+${newCustomers} this week`}
          href="/customers"
          icon={icons.customers}
        />
        <StatCard
          label="Total Books"
          value={books.length.toString()}
          hint={`${catEntries.length} categories`}
          href="/books"
          icon={icons.books}
        />
      </div>

      <div className="grid grid-cols-5 gap-5 mb-6">
        {/* Orders last 7 days */}
        <Card
          title="Orders — Last 7 Days"
          className="col-span-3"
          action={<span className="text-sm text-gray-500">{weekOrders} orders</span>}
        >
          <div className="px-6 pt-6 pb-4">
            <div className="flex items-end gap-3 h-44 border-b border-gray-200">
              {days.map((d) => (
                <div key={d.key} className="group relative flex-1 h-full flex flex-col justify-end items-center">
                  {/* Tooltip */}
                  <div className="pointer-events-none absolute bottom-full mb-1 hidden group-hover:block z-10 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg">
                    <div className="font-semibold">{d.date}</div>
                    <div>{d.count} orders · {formatPrice(d.value)}</div>
                  </div>
                  {d.count > 0 && (
                    <span className="text-xs font-semibold text-gray-700 mb-1">{d.count}</span>
                  )}
                  <div
                    className="w-full max-w-10 rounded-t transition-opacity group-hover:opacity-80"
                    style={{
                      height: `${(d.count / maxDay) * 85}%`,
                      minHeight: d.count > 0 ? 4 : 0,
                      backgroundColor: BRAND,
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-2">
              {days.map((d) => (
                <div
                  key={d.key}
                  className={`flex-1 text-center text-xs ${d.key === todayKey ? "font-bold text-gray-900" : "text-gray-500"}`}
                >
                  {d.key === todayKey ? "Today" : d.label}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-3">Only paid orders are counted. Hover a bar for details.</p>
          </div>
        </Card>

        {/* Order status */}
        <Card title="Order Status" className="col-span-2" action={<Link href="/orders" className="text-sm font-semibold text-gray-500 hover:text-gray-800">View all</Link>}>
          {orders.length === 0 ? (
            <Empty text="Belum ada pesanan." />
          ) : (
            <div className="p-6">
              <div className="flex h-3 rounded-full overflow-hidden gap-0.5 mb-6 bg-gray-100">
                {ORDER_STATUSES.map((s) =>
                  statusCount[s] > 0 ? (
                    <div
                      key={s}
                      title={`${statusLabel[s]}: ${statusCount[s]}`}
                      style={{ width: `${(statusCount[s] / orders.length) * 100}%`, backgroundColor: statusBarColor[s] }}
                    />
                  ) : null
                )}
              </div>
              <div className="flex flex-col gap-3">
                {ORDER_STATUSES.map((s) => (
                  <Link
                    key={s}
                    href={`/orders?status=${s}`}
                    className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-gray-50"
                  >
                    <span className="flex items-center gap-3 text-sm text-gray-700">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: statusBarColor[s] }} />
                      {statusLabel[s]}
                    </span>
                    <span className="text-sm text-gray-900">
                      <span className="font-bold">{statusCount[s]}</span>
                      <span className="text-gray-400 ml-2">
                        {Math.round((statusCount[s] / orders.length) * 100)}%
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-5 gap-5">
        {/* Recent orders */}
        <Card
          title="Recent Orders"
          className="col-span-3"
          action={<Link href="/orders" className="text-sm font-semibold text-gray-500 hover:text-gray-800">View all</Link>}
        >
          {recentOrders.length === 0 ? (
            <Empty text="Belum ada pesanan dari app." />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="text-sm text-gray-500 border-b">
                  <th className="px-6 py-3 text-left font-medium">Order</th>
                  <th className="px-6 py-3 text-left font-medium">Customer</th>
                  <th className="px-6 py-3 text-left font-medium">Date</th>
                  <th className="px-6 py-3 text-left font-medium">Total</th>
                  <th className="px-6 py-3 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b last:border-0 text-sm hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <Link href={`/orders/${order.id}`} className="font-medium text-gray-800 hover:underline">
                        #{order.order_code}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-gray-700">{order.customer_username || order.customer_email}</td>
                    <td className="px-6 py-4 text-gray-700">{formatDate(order.created_at)}</td>
                    <td className="px-6 py-4 text-gray-700">{formatPrice(order.total)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full whitespace-nowrap text-xs font-semibold ${statusStyle[order.status]}`}>
                        {statusLabel[order.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        {/* Books per category — mengisi tinggi penuh di samping Recent Orders */}
        <Card
          title="Books per Category"
          className="col-span-2"
          action={<span className="text-sm text-gray-500">{books.length} books</span>}
        >
          {catEntries.length === 0 ? (
            <Empty text="Belum ada kategori." />
          ) : (
            <div className="h-full flex flex-col">
              <div className="flex-1 p-6 flex flex-col justify-evenly gap-5">
                {catEntries.map(([name, count]) => (
                  <Link key={name} href={`/books?category=${encodeURIComponent(name)}`} className="block group">
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-gray-800 group-hover:underline">{name}</span>
                      <span className="text-gray-900">
                        <span className="font-bold">{count}</span>
                        <span className="text-gray-400 ml-2">
                          {books.length > 0 ? Math.round((count / books.length) * 100) : 0}%
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.round((count / maxCat) * 100)}%`, backgroundColor: BRAND }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
              <div className="px-6 py-4 border-t bg-gray-50 flex items-center justify-between">
                <Link href="/books" className="text-sm font-semibold text-gray-500 hover:text-gray-800">
                  Manage books
                </Link>
                <Link
                  href="/books/add"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90"
                  style={{ backgroundColor: BRAND }}
                >
                  + Add Book
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold" style={{ color: BRAND }}>Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of your store</p>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400 text-sm">
            Memuat dashboard...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </div>
  );
}
