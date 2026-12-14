import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import BookList, { type BookRow } from "@/components/BookList";
import CategoryManager from "@/components/CategoryManager";
import PageHeader from "@/components/PageHeader";
import SearchField from "@/components/SearchField";
import type { CategoryRow } from "@/lib/images";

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
        <div className="mb-6 rounded-inner bg-[#fff4d9] p-4 text-sm text-[#7a5200]">
          Tabel kategori belum siap: {catError.message}. Jalankan{" "}
          <code className="bg-white px-1 py-0.5 rounded">supabase/migrations/0004_categories_addresses_storage.sql</code>{" "}
          di SQL Editor Supabase.
        </div>
      ) : (
        <CategoryManager categories={categoryRows} bookCounts={bookCounts} />
      )}

      <h2 className="card-title mb-4 text-2xl">Book List</h2>
      <BookList
        books={books}
        filters={
          <>
            <form action="/books" className="relative w-full sm:w-auto">
              <SearchField defaultValue={q} placeholder="Search books" />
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
                    aria-current={isSelected ? "true" : undefined}
                    className="filter-pill px-4 py-2.5 text-xs"
                  >
                    {cat}
                  </Link>
                );
              })}
            </div>
          </>
        }
      >
        {loadError ? (
          <div className="notice-error">
            Gagal memuat data buku: {loadError}
            <div className="mt-2 text-xs">
              Pastikan skema SQL di{" "}
              <code className="rounded bg-white/70 px-1 py-0.5">
                supabase/migrations/0002_books.sql
              </code>{" "}
              sudah dijalankan di dashboard Supabase.
            </div>
          </div>
        ) : (
          <div className="card card-message">
            {q || catFilter
              ? "Tidak ada buku yang cocok dengan pencarian atau filter."
              : "Belum ada buku di database. Klik tombol 'Add Book' untuk menambahkan buku pertama."}
          </div>
        )}
      </BookList>

      {/* Counter */}
      <p className="mt-6 text-sm text-sage">Total: {books.length} buku</p>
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
      <PageHeader
        title="Books"
        subtitle={<>Manage books &amp; categories in your store</>}
        action={
          <Link href="/books/add" className="btn btn-primary px-6 py-3">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Book
          </Link>
        }
      />

      <Suspense
        fallback={
          <div className="card card-message">
            Memuat daftar buku...
          </div>
        }
      >
        <BooksList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
