import { REFUND_LABEL } from "@/lib/orders";

/** Tanda pesanan yang uangnya masuk setelah dibatalkan atau kedaluwarsa. */
export default function RefundBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-2xl bg-[#c0392b] px-3.5 py-1.5 text-xs font-semibold text-white ${className}`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
      {REFUND_LABEL}
    </span>
  );
}
