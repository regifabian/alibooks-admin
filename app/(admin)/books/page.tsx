import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import DeleteBookButton from "@/components/DeleteBookButton";
import BookCover from "@/components/BookCover";
import CategoryManager from "@/components/CategoryManager";
import type { CategoryRow } from "@/lib/images";

type BookRow = {
  id: number | string;
  title: string;
  author: string;
  category: string;
  price: number;
  image_url: string;
  synopsis: string;
  created_at: string;
};

function formatPrice(val: number | string) {
  const num = typeof val === "number" ? val : parseFloat(val) || 0;
  return "Rp " + num.toLocaleString("id-ID");
}

async function BooksList({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const catFilter = (sp.category ?? "").trim();

  const supabase = createAdminClient();

  let books: BookRow[] = [];
  let loadError: string | null = null;

  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    loadError = error.message;
  } else {
    books = (data as BookRow[]) ?? [];
    if (q) {
      const lower = q.toLowerCase();
      books = books.filter(
        (b) =>
          b.title.toLowerCase().includes(lower) ||
          b.author.toLowerCase().includes(lower)
      );
    }
    if (catFilter && catFilter !== "All") {
      books = books.filter(
        (b) => b.category.toLowerCase() === catFilter.toLowerCase()
      );
    }
  }

  // Kategori dari database (tabel categories) + jumlah buku per kategori
  const { data: catData, error: catError } = await supabase
    .from("categories")
    .select("id, name, image_url, show_on_home, sort_order")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  const categoryRows = (catData as CategoryRow[] | null) ?? [];

  const bookCounts: Record<string, number> = {};
  for (const b of (data as BookRow[] | null) ?? []) {
    bookCounts[b.category] = (bookCounts[b.category] ?? 0) + 1;
  }

  const categories = ["All", ...categoryRows.map((c) => c.name)];

  return (
    <>
      {catError ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm mb-6">
          Tabel kategori belum siap: {catError.message}. Jalankan{" "}
          <code className="bg-white px-1 py-0.5 rounded">supabase/migrations/0004_categories_addresses_storage.sql</code>{" "}
          di SQL Editor Supabase.
        </div>
      ) : (
        <CategoryManager categories={categoryRows} bookCounts={bookCounts} />
      )}

      <h2 className="text-lg font-bold mb-3" style={{ color: "#1a3a2a" }}>
        Book List
      </h2>
      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <form action="/books" className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search books"
            className="bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-700 placeholder-gray-400 outline-none w-72"
          />
          {catFilter && <input type="hidden" name="category" value={catFilter} />}
        </form>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const isSelected = (!catFilter && cat === "All") || catFilter === cat;
            return (
              <Link
                key={cat}
                href={
                  cat === "All"
                    ? q
                      ? `/books?q=${encodeURIComponent(q)}`
                      : "/books"
                    : `/books?category=${encodeURIComponent(cat)}${q ? `&q=${encodeURIComponent(q)}` : ""}`
                }
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  isSelected
                    ? "text-white"
                    : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
                style={isSelected ? { backgroundColor: "#1a3a2a" } : undefined}
              >
                {cat}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Error */}
      {loadError ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          Gagal memuat data buku: {loadError}
          <div className="mt-2 text-gray-600 text-xs">
            Pastikan skema SQL di{" "}
            <code className="bg-gray-100 px-1 py-0.5 rounded">
              supabase/migrations/0002_books.sql
            </code>{" "}
            sudah dijalankan di dashboard Supabase.
          </div>
        </div>
      ) : books.length === 0 ? (
        /* Empty state */
        <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-500 text-sm">
          {q || catFilter
            ? "Tidak ada buku yang cocok dengan pencarian atau filter."
            : "Belum ada buku di database. Klik tombol 'Add Book' untuk menambahkan buku pertama."}
        </div>
      ) : (
        /* Table */
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b text-sm text-gray-500">
                <th className="px-6 py-4 text-left font-medium">Book</th>
                <th className="px-6 py-4 text-left font-medium">Category</th>
                <th className="px-6 py-4 text-left font-medium">Price</th>
                <th className="px-6 py-4 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.id} className="border-b last:border-0">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      {/* Cover thumbnail */}
                      <div className="w-12 h-16 rounded overflow-hidden flex-shrink-0 bg-[#1a3a2a] flex items-center justify-center">
                        <BookCover src={book.image_url} alt={book.title} fit="contain" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900 text-sm">{book.title}</div>
                        <div className="text-gray-500 text-xs mt-0.5">{book.author}</div>
                        {book.synopsis && (
                          <div className="text-gray-400 text-xs mt-1 line-clamp-1 max-w-md">
                            {book.synopsis}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    <span className="px-2.5 py-1 bg-gray-100 rounded-lg text-xs font-medium">
                      {book.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    {formatPrice(book.price)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/books/edit/${book.id}`}
                        className="text-sm font-semibold text-gray-700 hover:text-gray-900"
                      >
                        Edit
                      </Link>
                      <DeleteBookButton id={book.id} title={book.title} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Counter */}
      <div className="flex items-center justify-between mt-5">
        <span className="text-sm text-gray-500">
          Total: {books.length} buku
        </span>
      </div>
    </>
  );
}

export default function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: "#1a3a2a" }}>
            Books
          </h1>
          <p className="text-gray-500 mt-1">Manage books &amp; categories in your store</p>
        </div>
        <Link
          href="/books/add"
          className="flex items-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
          style={{ backgroundColor: "#1a3a2a" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Book
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400 text-sm">
            Memuat daftar buku...
          </div>
        }
      >
        <BooksList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
