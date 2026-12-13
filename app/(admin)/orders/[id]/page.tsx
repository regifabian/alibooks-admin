import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import BookCover from "@/components/BookCover";
import CompleteOrderButton from "@/components/CompleteOrderButton";
import {
  REFUND_LABEL,
  formatDate,
  formatPrice,
  needsRefund,
  ordersHref,
  paymentTypeLabel,
  statusLabel,
  statusStyle,
  type OrderRow,
} from "@/lib/orders";

async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();

  if (error || !data) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-500 text-sm">
        {error ? `Gagal memuat pesanan: ${error.message}` : "Pesanan tidak ditemukan."}
      </div>
    );
  }

  const order = data as OrderRow;
  const items = order.items ?? [];

  return (
    <div className="grid grid-cols-3 gap-6 items-start">
      {/* Items */}
      <div className="col-span-2 bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b font-semibold text-gray-900">Items</div>
        {items.map((item, i) => (
          <div key={`${item.book_id}-${i}`} className="flex items-center gap-4 px-6 py-4 border-b last:border-0">
            <div className="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-[#1a3a2a]">
              <BookCover src={item.image_url} alt={item.title} fit="contain" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-900 text-sm">{item.title}</div>
              <div className="text-xs text-gray-500">{item.author}</div>
              <div className="text-xs text-gray-500 mt-1">
                {item.quantity} x {formatPrice(item.price)}
              </div>
            </div>
            <div className="font-semibold text-gray-900 text-sm">
              {formatPrice(Number(item.price) * Number(item.quantity))}
            </div>
          </div>
        ))}
        <div className="px-6 py-4 bg-gray-50 text-sm space-y-1">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Fee Delivery</span>
            <span>{formatPrice(order.delivery_fee)}</span>
          </div>
          <div className="flex justify-between font-bold text-gray-900 pt-2 border-t mt-2">
            <span>Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm p-6 text-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-900">#{order.order_code}</span>
            <span className={`px-4 py-1.5 rounded-full text-xs font-semibold ${statusStyle[order.status]}`}>
              {statusLabel[order.status]}
            </span>
          </div>
          <div>
            <div className="text-gray-500 text-xs">Date</div>
            <div className="text-gray-900">{formatDate(order.created_at, true)}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs">Customer</div>
            <Link
              href={ordersHref({ customer: order.user_id })}
              className="text-gray-900 hover:underline"
            >
              {order.customer_username || order.customer_email}
            </Link>
            <div className="text-gray-500">{order.customer_email}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs">Shipping Address</div>
            <div className="text-gray-900 whitespace-pre-line">{order.shipping_address || "-"}</div>
          </div>
          {order.status !== "processing" && (
            <div>
              <div className="text-gray-500 text-xs">Last Updated</div>
              <div className="text-gray-900">{formatDate(order.updated_at, true)}</div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 text-sm space-y-3">
          <div className="font-bold text-gray-900">Payment</div>
          {needsRefund(order) && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs font-semibold">
              {REFUND_LABEL}
            </div>
          )}
          <div>
            <div className="text-gray-500 text-xs">Method</div>
            <div className="text-gray-900">{paymentTypeLabel(order.payment_type)}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs">Paid At</div>
            <div className="text-gray-900">{order.paid_at ? formatDate(order.paid_at, true) : "-"}</div>
          </div>
          {order.status === "pending_payment" && order.payment_expires_at && (
            <div>
              <div className="text-gray-500 text-xs">Pay Before</div>
              <div className="text-gray-900">{formatDate(order.payment_expires_at, true)}</div>
            </div>
          )}
          <div>
            <div className="text-gray-500 text-xs">Midtrans Status</div>
            <div className="text-gray-900">{order.midtrans_status ?? "-"}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs">Midtrans Transaction ID</div>
            <div className="text-gray-900 break-all">{order.midtrans_transaction_id ?? "-"}</div>
          </div>
        </div>

        {order.status === "processing" && (
          <div className="bg-white rounded-2xl shadow-sm p-6 text-sm">
            <p className="text-gray-500 mb-4">
              Pesanan ini sudah dibayar. Setelah selesai dikirim, tandai sebagai selesai.
            </p>
            <CompleteOrderButton id={order.id} code={order.order_code} size="lg" />
          </div>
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
      <div className="mb-6">
        <h1 className="text-3xl font-bold" style={{ color: "#1a3a2a" }}>
          Order Detail
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          <Link href="/orders" className="hover:underline">
            Orders
          </Link>
          {" / Detail"}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400 text-sm">
            Memuat pesanan...
          </div>
        }
      >
        <OrderDetail params={params} />
      </Suspense>
    </div>
  );
}
