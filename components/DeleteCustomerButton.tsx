"use client";

import { useEffect, useState, useTransition } from "react";
import { deleteCustomer } from "@/app/(admin)/customers/actions";

export default function DeleteCustomerButton({
  id,
  name,
  orderCount,
}: {
  id: string;
  name: string;
  orderCount: number;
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
      const result = await deleteCustomer(id);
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
        className="text-sm font-semibold text-red-500 hover:text-red-700 disabled:opacity-50"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-customer-title-${id}`}
            className="w-full max-w-sm rounded-2xl bg-white p-6 text-left shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#dc2626"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </div>

            <h2
              id={`delete-customer-title-${id}`}
              className="text-center text-lg font-bold"
              style={{ color: "#1a3a2a" }}
            >
              Hapus Akun Customer?
            </h2>
            <p className="mt-2 text-center text-sm text-gray-500 whitespace-normal">
              Akun <span className="font-semibold text-gray-800">{name}</span>{" "}
              akan dihapus permanen. Alamat, wishlist
              {orderCount > 0 ? (
                <>
                  , dan{" "}
                  <span className="font-semibold text-red-600">{orderCount} pesanan</span>
                </>
              ) : null}{" "}
              milik akun ini juga ikut terhapus. Tindakan ini tidak bisa dibatalkan.
            </p>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-600 whitespace-normal">
                Gagal menghapus akun: {error}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={close}
                disabled={isPending}
                className="flex-1 rounded-xl border py-2.5 text-sm font-semibold transition-colors hover:bg-green-50 disabled:opacity-50"
                style={{ borderColor: "#1a3a2a", color: "#1a3a2a" }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPending}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {isPending ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
