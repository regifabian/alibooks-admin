"use client";

import { useState } from "react";
import Link from "next/link";
import BookCover from "@/components/BookCover";
import CategoryPill from "@/components/CategoryPill";
import DeleteBookButton from "@/components/DeleteBookButton";
import { formatPrice } from "@/lib/orders";

export type BookRow = {
  id: number | string;
  title: string;
  author: string;
  category: string;
  price: number;
  image_url: string;
  synopsis: string;
  created_at: string;
};

type View = "grid" | "list";

const views: { key: View; label: string; icon: React.ReactNode }[] = [
  {
    key: "grid",
    label: "Grid",
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
  },
  {
    key: "list",
    label: "List",
    icon: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  },
];

/**
 * Daftar buku dengan pilihan tampilan Grid atau List. `filters` tampil di
 * sebelah tombol pilihan. `children` adalah pesan yang tampil kalau `books` kosong.
 */
export default function BookList({
  books,
  filters,
  children,
}: {
  books: BookRow[];
  filters: React.ReactNode;
  children: React.ReactNode;
}) {
  const [view, setView] = useState<View>("grid");

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {filters}
        <div className="ml-auto flex rounded-full bg-surface p-1 shadow-card">
          {views.map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={view === v.key}
              onClick={() => setView(v.key)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                view === v.key ? "bg-brand text-white" : "text-sage hover:bg-mint hover:text-forest"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {v.icon}
              </svg>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {books.length === 0 ? (
        children
      ) : view === "grid" ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-5 xl:grid-cols-4 min-[87rem]:grid-cols-5">
          {books.map((book) => (
            <li
              key={book.id}
              className="card group relative flex flex-col p-3 transition-[translate,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-float"
            >
              <div className="aspect-2/3 overflow-hidden rounded-inner bg-mint shadow-card">
                <BookCover src={book.image_url} alt={book.title} />
              </div>
              {/* Selalu terlihat di layar sentuh, karena tidak ada hover. */}
              <div className="absolute top-5 right-5 flex flex-col items-end gap-1.5 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                <Link
                  href={`/books/edit/${book.id}`}
                  className="btn btn-sm bg-surface text-forest shadow-card hover:bg-mint"
                >
                  Edit
                </Link>
                <DeleteBookButton
                  id={book.id}
                  title={book.title}
                  className="btn btn-sm bg-surface text-[#b93a2e] shadow-card hover:bg-[#fdecea]"
                />
              </div>
              <div className="flex flex-1 flex-col items-start px-1.5 pt-3.5 pb-1.5">
                <h3 className="line-clamp-2 text-sm leading-snug font-bold">{book.title}</h3>
                <p className="mt-0.5 mb-2.5 line-clamp-1 text-xs text-sage">{book.author}</p>
                <CategoryPill name={book.category} />
                <p className="mt-auto pt-3 font-display text-lg font-bold">{formatPrice(book.price)}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col gap-3">
          {books.map((book) => (
            <li
              key={book.id}
              className="card flex flex-wrap items-center gap-x-6 gap-y-3 p-4 transition-shadow duration-200 hover:shadow-float"
            >
              <div className="flex min-w-60 flex-1 items-center gap-4">
                <div className="h-18 w-12 shrink-0 overflow-hidden rounded-lg bg-mint shadow-card">
                  <BookCover src={book.image_url} alt={book.title} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold">{book.title}</h3>
                  <p className="mt-0.5 text-xs text-sage">{book.author}</p>
                  {book.synopsis && (
                    <p className="mt-1 line-clamp-1 max-w-md text-xs text-sage">{book.synopsis}</p>
                  )}
                </div>
              </div>
              <div className="w-36">
                <CategoryPill name={book.category} />
              </div>
              <div className="w-24 text-sm font-bold tabular-nums">{formatPrice(book.price)}</div>
              <div className="flex items-center gap-1">
                <Link href={`/books/edit/${book.id}`} className="btn btn-sm btn-ghost">
                  Edit
                </Link>
                <DeleteBookButton id={book.id} title={book.title} className="btn btn-sm btn-danger-ghost" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
