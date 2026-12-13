import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import DeleteCustomerButton from "@/components/DeleteCustomerButton";
import { getInitials } from "@/lib/customers";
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
      <div className="flex items-center gap-4 mb-5">
        <form action="/customers" className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search customers"
            className="bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-700 placeholder-gray-400 outline-none w-72"
          />
        </form>
        <span className="text-sm text-gray-500">
          Admin can view and delete customer accounts.
        </span>
      </div>

      {/* Error */}
      {loadError ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          Gagal memuat data customer: {loadError}
          <div className="mt-2 text-gray-600 text-xs">
            Pastikan skema SQL di{" "}
            <code className="bg-gray-100 px-1 py-0.5 rounded">
              supabase/migrations/0001_customers.sql
            </code>{" "}
            sudah dijalankan di dashboard Supabase.
          </div>
        </div>
      ) : customers.length === 0 ? (
        /* Empty state */
        <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-500 text-sm">
          {q
            ? "Tidak ada customer yang cocok dengan pencarian."
            : "Belum ada customer yang mendaftar di app."}
        </div>
      ) : (
        /* Table */
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b text-sm text-gray-500">
                <th className="px-6 py-4 text-left font-medium">Customer</th>
                <th className="px-6 py-4 text-left font-medium">Email</th>
                <th className="px-6 py-4 text-left font-medium">Joined</th>
                <th className="px-6 py-4 text-left font-medium">Orders</th>
                <th className="px-6 py-4 text-left font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((cust) => (
                <tr key={cust.id} className="border-b last:border-0">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{ backgroundColor: "#1a3a2a" }}
                      >
                        {getInitials(cust.username || cust.email)}
                      </div>
                      <span className="font-semibold text-gray-900 text-sm">
                        {cust.username || cust.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">{cust.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {formatJoined(cust.created_at)}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {orderCounts[cust.id] ?? 0}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <Link
                        href={ordersHref({ customer: cust.id })}
                        className="text-sm font-semibold hover:underline"
                        style={{ color: "#1a3a2a" }}
                      >
                        Lihat pesanan ({orderCounts[cust.id] ?? 0})
                      </Link>
                      <DeleteCustomerButton
                        id={cust.id}
                        name={cust.username || cust.email}
                        orderCount={orderCounts[cust.id] ?? 0}
                      />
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

export default function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold" style={{ color: "#1a3a2a" }}>
          Customers
        </h1>
        <p className="text-gray-500 mt-1">Registered users of the app</p>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400 text-sm">
            Memuat data customer...
          </div>
        }
      >
        <CustomersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
