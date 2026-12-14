import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import CustomerAvatar from "@/components/CustomerAvatar";
import DeleteCustomerButton from "@/components/DeleteCustomerButton";
import PageHeader from "@/components/PageHeader";
import SearchField from "@/components/SearchField";
import { ordersHref } from "@/lib/orders";

type CustomerRow = {
  id: string;
  username: string;
  email: string;
  created_at: string;
};

function formatJoined(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const day = d.getDate().toString().padStart(2, "0");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

async function CustomersList({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();

  const supabase = createAdminClient();

  let customers: CustomerRow[] = [];
  let loadError: string | null = null;

  const { data, error } = await supabase
    .from("customers")
    .select("id, username, email, created_at")
    .order("created_at", { ascending: false });

  // Jumlah pesanan per customer (semua status) dari tabel orders.
  const orderCounts: Record<string, number> = {};
  const { data: orderRows } = await supabase.from("orders").select("user_id");
  for (const row of (orderRows as { user_id: string }[] | null) ?? []) {
    orderCounts[row.user_id] = (orderCounts[row.user_id] ?? 0) + 1;
  }

  if (error) {
    loadError = error.message;
  } else {
    customers = (data as CustomerRow[]) ?? [];
    if (q) {
      const lower = q.toLowerCase();
      customers = customers.filter(
        (c) =>
          c.username.toLowerCase().includes(lower) ||
          c.email.toLowerCase().includes(lower)
      );
    }
  }

  return (
    <>
      {/* Search + Note */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <form action="/customers" className="relative w-full sm:w-auto">
          <SearchField defaultValue={q} placeholder="Search customers" />
        </form>
        <span className="text-sm text-sage">
          Admin can view and delete customer accounts.
        </span>
      </div>

      {/* Error */}
      {loadError ? (
        <div className="notice-error">
          Gagal memuat data customer: {loadError}
          <div className="mt-2 text-xs">
            Pastikan skema SQL di{" "}
            <code className="rounded bg-white/70 px-1 py-0.5">
              supabase/migrations/0001_customers.sql
            </code>{" "}
            sudah dijalankan di dashboard Supabase.
          </div>
        </div>
      ) : customers.length === 0 ? (
        /* Empty state */
        <div className="card card-message">
          {q
            ? "Tidak ada customer yang cocok dengan pencarian."
            : "Belum ada customer yang mendaftar di app."}
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {customers.map((cust) => {
            const name = cust.username || cust.email;
            const orderCount = orderCounts[cust.id] ?? 0;
            return (
              <li
                key={cust.id}
                className="card flex flex-col gap-5 p-6 transition-shadow duration-200 hover:shadow-float"
              >
                <div className="flex items-center gap-4">
                  <CustomerAvatar src={null} name={name} />
                  <div className="min-w-0">
                    <div className="truncate text-base font-bold">{name}</div>
                    <div className="truncate text-sm text-sage" title={cust.email}>{cust.email}</div>
                  </div>
                </div>
                <dl className="flex gap-10 text-sm tabular-nums">
                  <div>
                    <dt className="text-xs text-sage">Joined</dt>
                    <dd className="font-semibold">{formatJoined(cust.created_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-sage">Orders</dt>
                    <dd className="font-semibold">{orderCount}</dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                  <Link href={ordersHref({ customer: cust.id })} className="btn btn-sm btn-soft">
                    Lihat pesanan ({orderCount})
                  </Link>
                  <DeleteCustomerButton id={cust.id} name={name} orderCount={orderCount} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <div>
      <PageHeader title="Customers" subtitle="Registered users of the app" />

      <Suspense
        fallback={
          <div className="card card-message">
            Memuat data customer...
          </div>
        }
      >
        <CustomersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
