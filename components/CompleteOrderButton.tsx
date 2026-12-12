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
        className={`rounded-xl font-semibold text-white disabled:opacity-50 transition-opacity hover:opacity-90 ${
          size === "lg" ? "px-6 py-3 text-sm" : "px-4 py-1.5 text-xs"
        }`}
        style={{ backgroundColor: "#1a3a2a" }}
      >
        {isPending ? "Saving..." : "Selesai"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`complete-order-title-${id}`}
            className="w-full max-w-sm rounded-2xl bg-white p-6 text-left shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#15803d"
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
              className="text-center text-lg font-bold"
              style={{ color: "#1a3a2a" }}
            >
              Selesaikan Pesanan?
            </h2>
            <p className="mt-2 text-center text-sm text-gray-500 whitespace-normal">
              Tandai pesanan{" "}
              <span className="font-semibold text-gray-800">#{code}</span>{" "}
              sebagai <span className="font-semibold text-green-700">Completed</span>.
              Pastikan pesanan sudah selesai diproses dan dikirim.
            </p>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-600 whitespace-normal">
                Gagal menyelesaikan pesanan: {error}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={close}
                disabled={isPending}
                className="flex-1 rounded-xl border border-red-500 bg-red-50 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPending}
                className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: "#1a3a2a" }}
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
