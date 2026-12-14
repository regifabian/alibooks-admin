import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  OrderStatusDonut,
  OrdersBarChart,
  Sparkline,
  type DayStat,
} from "@/components/DashboardCharts";
import PageHeader from "@/components/PageHeader";
import RefundNotice from "@/components/RefundNotice";
import StatusBadge from "@/components/StatusBadge";
import {
  formatDate,
  formatPrice,
  isPaidOrder,
  type OrderRow,
  type OrderStatus,
} from "@/lib/orders";

const TIME_ZONE = "Asia/Jakarta";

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
      className={`card flex h-full items-center gap-4 p-5 transition-shadow duration-200 ${
        href ? "hover:shadow-float" : ""
      } ${highlight ? "bg-[#fff8e8] ring-1 ring-[#f0cf85]" : ""}`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
          highlight ? "bg-[#fbe3ae] text-[#7a5200]" : "bg-mint text-leaf"
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-sm text-sage">{label}</div>
        <div className="truncate font-display text-3xl leading-tight font-bold text-forest">{value}</div>
        {hint && (
          <div className={`text-xs ${highlight ? "font-semibold text-[#7a5200]" : "text-sage"}`}>{hint}</div>
        )}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-card">
      {body}
    </Link>
  ) : (
    body
  );
}

const icons = {
  orders: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  pending: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  customers: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  books: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    <section className={`card flex flex-col p-6 ${className}`}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="card-title">{title}</h2>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </section>
  );
}

function ViewAll() {
  return (
    <Link href="/orders" className="btn btn-sm btn-ghost -mr-3">
      View all
    </Link>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="card-message">{text}</div>;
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
  const days: DayStat[] = Array.from({ length: 7 }, (_, i) => {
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
        <div className="notice-error mb-6">
          Sebagian data gagal dimuat: {errors.join("; ")}
        </div>
      )}

      <RefundNotice orders={orders} />

      <div className="mb-5 grid gap-5 xl:grid-cols-2">
        {/* Pendapatan: pusat perhatian halaman ini */}
        <section className="flex flex-col justify-between gap-6 overflow-hidden rounded-panel bg-linear-to-br from-forest to-leaf p-7 text-white shadow-float">
          <div>
            <h2 className="text-sm font-semibold text-white/85">Revenue</h2>
            <div className="mt-2 font-display text-6xl leading-none font-bold tracking-tight sm:text-7xl">
              {compactRupiah(revenue)}
            </div>
            <div className="mt-3 text-sm text-white/85">{paidOrders.length} paid orders</div>
          </div>
          <div>
            <Sparkline days={days} />
            <div className="mt-2 flex justify-between text-xs text-white/85">
              <span>{days[0].date}</span>
              <span>{days[days.length - 1].date}</span>
            </div>
          </div>
        </section>

        <div className="grid gap-5 sm:grid-cols-2">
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
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-5">
        {/* Orders last 7 days */}
        <Card
          title="Orders — Last 7 Days"
          className="xl:col-span-3"
          action={<span className="text-sm text-sage">{weekOrders} orders</span>}
        >
          <div className="flex h-full flex-col">
            <div className="flex-1">
              <OrdersBarChart days={days} todayKey={todayKey} />
            </div>
            <p className="mt-4 text-xs text-sage">Only paid orders are counted. Hover a bar for details.</p>
          </div>
        </Card>

        {/* Order status */}
        <Card title="Order Status" className="xl:col-span-2" action={<ViewAll />}>
          {orders.length === 0 ? (
            <Empty text="Belum ada pesanan." />
          ) : (
            <OrderStatusDonut counts={statusCount} total={orders.length} />
          )}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-5">
        {/* Recent orders */}
        <Card title="Recent Orders" className="xl:col-span-3" action={<ViewAll />}>
          {recentOrders.length === 0 ? (
            <Empty text="Belum ada pesanan dari app." />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/orders/${order.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-inner bg-page/70 px-4 py-3 text-sm transition-colors duration-200 hover:bg-mint"
                  >
                    <span className="min-w-40 flex-1">
                      <span className="block font-bold tabular-nums">#{order.order_code}</span>
                      <span className="block text-xs text-sage">
                        {order.customer_username || order.customer_email} · {formatDate(order.created_at)}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatPrice(order.total)}</span>
                    <span className="sm:w-36 sm:text-right">
                      <StatusBadge status={order.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Books per category — mengisi tinggi penuh di samping Recent Orders */}
        <Card
          title="Books per Category"
          className="xl:col-span-2"
          action={<span className="text-sm text-sage">{books.length} books</span>}
        >
          {catEntries.length === 0 ? (
            <Empty text="Belum ada kategori." />
          ) : (
            <div className="flex h-full flex-col gap-7">
              <div className="flex flex-1 flex-col justify-evenly gap-6">
                {catEntries.map(([name, count]) => (
                  <Link key={name} href={`/books?category=${encodeURIComponent(name)}`} className="group block rounded-inner">
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-semibold group-hover:underline">{name}</span>
                      <span className="tabular-nums">
                        <span className="font-bold">{count}</span>
                        <span className="ml-2 text-sage">
                          {books.length > 0 ? Math.round((count / books.length) * 100) : 0}%
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-mint">
                      <div
                        className="h-full rounded-full bg-linear-to-r from-leaf to-moss"
                        style={{ width: `${Math.round((count / maxCat) * 100)}%` }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <Link href="/books" className="btn btn-ghost -ml-3">
                  Manage books
                </Link>
                <Link href="/books/add" className="btn btn-primary">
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
      <PageHeader title="Dashboard" subtitle="Overview of your store" />

      <Suspense
        fallback={
          <div className="card card-message">
            Memuat dashboard...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </div>
  );
}
