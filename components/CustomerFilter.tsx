"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { CustomerOption } from "@/lib/customers";
import { ordersHref, type OrderStatus } from "@/lib/orders";

/**
 * Dropdown customer yang bisa dicari. Pilihannya disimpan di URL, jadi data
 * pesanan tetap diambil di server.
 */
export default function CustomerFilter({
  customers,
  selectedId,
  status,
}: {
  customers: CustomerOption[];
  selectedId: string | null;
  status: OrderStatus | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const q = query.trim().toLowerCase();
  const matches = customers.filter(
    (c) => c.username.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
  );
  // null = "Semua customer". Disembunyikan saat mencari supaya Enter memilih hasil pencarian.
  const options: (CustomerOption | null)[] = q ? matches : [null, ...matches];
  const selected = customers.find((c) => c.id === selectedId);

  // Tutup dropdown kalau user mengklik di luarnya.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Next.js menyimpan state halaman yang ditinggalkan. Tutup dropdown supaya
  // tidak masih terbuka saat user kembali ke halaman ini.
  useLayoutEffect(() => () => setOpen(false), []);

  // Opsi yang dipilih dengan panah keyboard harus selalu terlihat.
  useEffect(() => {
    if (open) listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const toggle = () => {
    setQuery("");
    setActiveIndex(0);
    setOpen(!open);
  };

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const select = (customer: CustomerOption | null) => {
    close();
    startTransition(() => {
      router.push(ordersHref({ customer: customer?.id, status }));
    });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(Math.max(0, Math.min(activeIndex + 1, options.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(Math.max(activeIndex - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex < options.length) select(options[activeIndex]);
    } else if (e.key === "Escape") {
      close();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-3 mb-4">
      <span id="customer-filter-label" className="text-sm font-semibold text-gray-700">
        Customer
      </span>
      <div ref={rootRef} className="relative w-80">
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby="customer-filter-label customer-filter-value"
          className="w-full flex items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700"
        >
          <span id="customer-filter-value" className={`truncate ${isPending ? "opacity-50" : ""}`}>
            {selected ? selected.username || selected.email : "Semua customer"}
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 flex-shrink-0">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {open && (
          <div className="absolute left-0 top-full z-20 mt-2 w-full rounded-xl border border-gray-200 bg-white shadow-lg overflow-hidden">
            <input
              type="text"
              autoFocus
              role="combobox"
              aria-label="Cari customer"
              aria-expanded
              aria-controls="customer-filter-list"
              aria-activedescendant={
                options.length > 0 ? `customer-filter-option-${activeIndex}` : undefined
              }
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Cari username atau email"
              className="w-full border-b border-gray-200 px-4 py-2.5 text-sm text-gray-700 placeholder-gray-400 outline-none"
            />
            <ul
              ref={listRef}
              id="customer-filter-list"
              role="listbox"
              aria-labelledby="customer-filter-label"
              className="max-h-72 overflow-y-auto py-1"
            >
              {options.map((c, i) => {
                const isSelected = (c?.id ?? null) === selectedId;
                return (
                  <li
                    key={c?.id ?? "all"}
                    id={`customer-filter-option-${i}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => select(c)}
                    onMouseMove={() => setActiveIndex(i)}
                    className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm ${
                      i === activeIndex ? "bg-green-50" : ""
                    }`}
                  >
                    {c ? (
                      <>
                        <span className={`min-w-0 ${c.orderCount === 0 ? "opacity-50" : ""}`}>
                          <span className={`block truncate text-gray-900 ${isSelected ? "font-bold" : "font-medium"}`}>
                            {c.username || c.email}
                          </span>
                          <span className="block truncate text-xs text-gray-500">{c.email}</span>
                        </span>
                        <span className="flex-shrink-0 text-xs text-gray-500">
                          {c.orderCount} pesanan
                        </span>
                      </>
                    ) : (
                      <span className={`text-gray-900 ${isSelected ? "font-bold" : "font-medium"}`}>
                        Semua customer
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            {options.length === 0 && (
              <div className="px-4 pb-3 text-sm text-gray-500">Customer tidak ditemukan.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
