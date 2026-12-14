import { statusLabel, statusStyle, type OrderStatus } from "@/lib/orders";

/** Badge status pesanan. Dipakai di semua halaman supaya warnanya sama. */
export default function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${statusStyle[status]}`}
    >
      {statusLabel[status]}
    </span>
  );
}
