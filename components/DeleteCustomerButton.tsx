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
        className="btn btn-sm btn-danger-ghost bg-[#fdecea]"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>

      {open && (
        <div
          className="modal-backdrop"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-customer-title-${id}`}
            className="modal-panel max-w-sm text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#fdecea]">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#c0392b"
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
              className="card-title text-center text-xl"
            >
              Hapus Akun Customer?
            </h2>
            <p className="mt-2 text-center text-sm text-sage whitespace-normal">
              Akun <span className="font-semibold text-forest">{name}</span>{" "}
              akan dihapus permanen. Alamat, wishlist
              {orderCount > 0 ? (
                <>
                  , dan{" "}
                  <span className="font-semibold text-[#c0392b]">{orderCount} pesanan</span>
                </>
              ) : null}{" "}
              milik akun ini juga ikut terhapus. Tindakan ini tidak bisa dibatalkan.
            </p>

            {error && (
              <p className="notice-error mt-4 px-3 py-2 text-center text-xs whitespace-normal">
                Gagal menghapus akun: {error}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={close}
                disabled={isPending}
                className="btn btn-soft flex-1"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPending}
                className="btn btn-danger flex-1"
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
