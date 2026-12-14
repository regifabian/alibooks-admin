"use client";

import { useEffect, useState, useTransition } from "react";
import { completeOrder } from "@/app/(admin)/orders/actions";

export default function CompleteOrderButton({
  id,
  code,
  size = "sm",
}: {
  id: number;
  code: string;
  size?: "sm" | "lg";
}) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (isPending) return;
    setOpen(false);
    setError(null);
  };

  // Tutup popup dengan tombol Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        setOpen(false);
        setError(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isPending]);

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await completeOrder(id);
      if (result.error) {
        setError(result.error);
      } else {
        setOpen(false);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={isPending}
        className={`btn btn-primary ${size === "lg" ? "px-6 py-3" : "btn-sm"}`}
      >
        {isPending ? "Saving..." : "Selesai"}
      </button>

      {open && (
        <div
          className="modal-backdrop"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`complete-order-title-${id}`}
            className="modal-panel max-w-sm text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-mint">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#2f7a4b"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>

            <h2
              id={`complete-order-title-${id}`}
              className="card-title text-center text-xl"
            >
              Selesaikan Pesanan?
            </h2>
            <p className="mt-2 text-center text-sm text-sage whitespace-normal">
              Tandai pesanan{" "}
              <span className="font-semibold text-forest">#{code}</span>{" "}
              sebagai <span className="font-semibold text-leaf">Completed</span>.
              Pastikan pesanan sudah selesai diproses dan dikirim.
            </p>

            {error && (
              <p className="notice-error mt-4 px-3 py-2 text-center text-xs whitespace-normal">
                Gagal menyelesaikan pesanan: {error}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={close}
                disabled={isPending}
                className="btn btn-danger-ghost flex-1 bg-[#fdecea]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPending}
                className="btn btn-primary flex-1"
              >
                {isPending ? "Menyimpan..." : "Ya, Selesai"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
