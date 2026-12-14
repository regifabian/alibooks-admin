import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import BookCover from "@/components/BookCover";
import CompleteOrderButton from "@/components/CompleteOrderButton";
import PageHeader from "@/components/PageHeader";
import RefundBadge from "@/components/RefundBadge";
import StatusBadge from "@/components/StatusBadge";
import {
  formatDate,
  formatPrice,
  needsRefund,
  ordersHref,
  paymentTypeLabel,
  type OrderRow,
} from "@/lib/orders";

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-0.5 text-xs text-sage">{label}</div>
      {children}
    </div>
  );
}

async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();

  if (error || !data) {
    return (
      <div className="card card-message">
        {error ? `Gagal memuat pesanan: ${error.message}` : "Pesanan tidak ditemukan."}
      </div>
    );
  }

  const order = data as OrderRow;
  const items = order.items ?? [];

  return (
    <div className="grid items-start gap-5 text-sm xl:grid-cols-3">
      {/* Items */}
      <section className="card p-6 xl:col-span-2">
        <h2 className="card-title mb-4">Items</h2>
        <ul className="flex flex-col gap-2.5">
          {items.map((item, i) => (
            <li key={`${item.book_id}-${i}`} className="flex items-center gap-4 rounded-inner bg-page/70 p-3 pr-5">
              <div className="h-18 w-12 shrink-0 overflow-hidden rounded-lg bg-mint shadow-card">
                <BookCover src={item.image_url} alt={item.title} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold">{item.title}</div>
                <div className="text-xs text-sage">{item.author}</div>
                <div className="mt-1 text-xs text-sage tabular-nums">
                  {item.quantity} x {formatPrice(item.price)}
                </div>
              </div>
              <div className="font-bold tabular-nums">
                {formatPrice(Number(item.price) * Number(item.quantity))}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 space-y-2 px-5 tabular-nums">
          <div className="flex justify-between text-sage">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sage">
            <span>Fee Delivery</span>
            <span>{formatPrice(order.delivery_fee)}</span>
          </div>
          <div className="flex items-baseline justify-between pt-1 font-bold">
            <span>Total</span>
            <span className="font-display text-2xl">{formatPrice(order.total)}</span>
          </div>
        </div>
      </section>

      {/* Info */}
      <div className="grid gap-5 md:max-xl:grid-cols-2">
        <section className="card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="card-title">#{order.order_code}</h2>
            <StatusBadge status={order.status} />
          </div>
          <Info label="Date">{formatDate(order.created_at, true)}</Info>
          <Info label="Customer">
            <Link href={ordersHref({ customer: order.user_id })} className="font-semibold hover:underline">
              {order.customer_username || order.customer_email}
            </Link>
            <div className="break-all text-sage">{order.customer_email}</div>
          </Info>
          {order.status !== "processing" && (
            <Info label="Last Updated">{formatDate(order.updated_at, true)}</Info>
          )}
        </section>

        <section className="card p-6">
          <h2 className="card-title mb-3">Shipping Address</h2>
          <div className="leading-relaxed whitespace-pre-line">{order.shipping_address || "-"}</div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="card-title">Payment</h2>
          {needsRefund(order) && <RefundBadge />}
          <Info label="Method">{paymentTypeLabel(order.payment_type)}</Info>
          <Info label="Paid At">{order.paid_at ? formatDate(order.paid_at, true) : "-"}</Info>
          {order.status === "pending_payment" && order.payment_expires_at && (
            <Info label="Pay Before">{formatDate(order.payment_expires_at, true)}</Info>
          )}
          <Info label="Midtrans Status">{order.midtrans_status ?? "-"}</Info>
          <Info label="Midtrans Transaction ID">
            <span className="break-all">{order.midtrans_transaction_id ?? "-"}</span>
          </Info>
        </section>

        {order.status === "processing" && (
          <section className="card p-6">
            <p className="mb-4 text-sage">
              Pesanan ini sudah dibayar. Setelah selesai dikirim, tandai sebagai selesai.
            </p>
            <CompleteOrderButton id={order.id} code={order.order_code} size="lg" />
          </section>
        )}
      </div>
    </div>
  );
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div>
      <PageHeader
        title="Order Detail"
        subtitle={
          <>
            <Link href="/orders" className="hover:underline">
              Orders
            </Link>
            {" / Detail"}
          </>
        }
      />

      <Suspense
        fallback={
          <div className="card card-message">
            Memuat pesanan...
          </div>
        }
      >
        <OrderDetail params={params} />
      </Suspense>
    </div>
  );
}
