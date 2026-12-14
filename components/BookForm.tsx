"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveImageSrc, uploadImage } from "@/lib/images";

type Props = {
  /** Kosong = mode tambah buku. Diisi = mode edit buku dengan id ini. */
  bookId?: string;
};

/**
 * Next.js menyimpan isi halaman yang ditinggalkan. Form dibuat ulang setiap kali
 * user meninggalkannya, supaya isian lama tidak muncul saat dibuka lagi.
 */
export default function BookForm({ bookId }: Props) {
  const [formKey, setFormKey] = useState(0);
  useLayoutEffect(() => () => setFormKey((key) => key + 1), []);

  return <BookFormFields key={formKey} bookId={bookId} />;
}

function BookFormFields({ bookId }: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const isEdit = Boolean(bookId);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [imageUrl, setImageUrl] = useState(""); // nilai tersimpan di DB
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(""); // blob: untuk file baru
  const [previewFailed, setPreviewFailed] = useState(false);

  const [categories, setCategories] = useState<string[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Muat kategori (+ data buku kalau mode edit)
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data: cats, error: catErr } = await supabase
          .from("categories")
          .select("name")
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });
        if (catErr) throw new Error("Gagal memuat kategori: " + catErr.message);
        const names = (cats ?? []).map((c: { name: string }) => c.name);

        if (bookId) {
          const { data, error } = await supabase
            .from("books")
            .select("*")
            .eq("id", bookId)
            .single();
          if (error) throw new Error("Gagal memuat data buku: " + error.message);
          if (cancelled) return;
          setTitle(data.title ?? "");
          setAuthor(data.author ?? "");
          setPrice(data.price != null ? String(data.price) : "");
          setSynopsis(data.synopsis ?? "");
          setImageUrl(data.image_url ?? "");
          setCategory(data.category ?? "");
          // Kategori lama yang sudah tidak ada tetap ditampilkan agar tidak hilang diam-diam
          if (data.category && !names.includes(data.category)) names.push(data.category);
        }
        if (cancelled) return;
        setCategories(names);
        if (!bookId && names.length > 0) setCategory(names[0]);
      } catch (err) {
        if (!cancelled) setErrorMsg(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [bookId, supabase]);

  // Bersihkan blob URL preview
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handlePickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("File harus berupa gambar (PNG, JPG, WEBP).");
      return;
    }
    setErrorMsg("");
    setImageFile(file);
    setPreviewFailed(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const shownImage = previewUrl || resolveImageSrc(imageUrl);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const missing: string[] = [];
    if (!shownImage) missing.push("Gambar buku");
    if (!category.trim()) missing.push("Kategori");
    if (!title.trim()) missing.push("Judul");
    if (!author.trim()) missing.push("Penulis");
    const priceNum = Number(price);
    if (!price.trim() || !Number.isFinite(priceNum) || priceNum <= 0) missing.push("Harga (lebih dari 0)");
    if (!synopsis.trim()) missing.push("Sinopsis");
    if (missing.length > 0) {
      setErrorMsg("Wajib diisi: " + missing.join(", ") + ".");
      return;
    }

    setIsSaving(true);
    try {
      let finalImage = imageUrl.trim();
      if (imageFile) {
        finalImage = await uploadImage(supabase, imageFile, "books");
      }

      const payload = {
        title: title.trim(),
        author: author.trim(),
        category: category.trim(),
        price: priceNum,
        image_url: finalImage,
        synopsis: synopsis.trim(),
      };

      const { error } = isEdit
        ? await supabase.from("books").update(payload).eq("id", bookId!)
        : await supabase.from("books").insert([payload]);
      if (error) throw error;

      router.push("/books");
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan buku.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isFetching) {
    return (
      <div className="card card-message">
        Memuat form...
      </div>
    );
  }

  return (
    <>
      {errorMsg && (
        <div className="notice-error mb-5">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="card p-6 md:p-8">
          <div className="flex flex-col gap-10 lg:flex-row">
            {/* Cover Image: upload + preview */}
            <div className="flex-shrink-0 flex flex-col items-center">
              <label className="field-label self-start">
                Cover Image *
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative flex h-84 w-60 flex-col items-center justify-center gap-3 overflow-hidden rounded-card border-2 border-dashed border-moss bg-page/60 p-2.5 transition-colors duration-200 hover:border-leaf hover:bg-mint/60"
              >
                {shownImage && !previewFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={shownImage}
                    alt="Preview cover"
                    className="h-full w-full rounded-inner object-contain"
                    onError={() => setPreviewFailed(true)}
                  />
                ) : (
                  <>
                    <div className="text-leaf">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                    </div>
                    <div className="text-center px-4">
                      <div className="text-sm font-semibold">
                        {previewFailed ? "Gambar tidak bisa dimuat" : "Upload Cover"}
                      </div>
                      <div className="mt-0.5 text-xs text-sage">Klik untuk memilih gambar</div>
                    </div>
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handlePickFile}
              />
              <div className="mt-4 flex w-60 flex-col items-center gap-2 text-center">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-sm btn-soft"
                >
                  {shownImage ? "Ganti Gambar" : "Pilih Gambar"}
                </button>
                <span className="max-w-full truncate text-xs text-sage">
                  {imageFile ? imageFile.name : "PNG / JPG / WEBP, maks 5 MB"}
                </span>
              </div>
            </div>

            {/* Form Fields */}
            <div className="flex flex-1 flex-col gap-6">
              <div>
                <label className="field-label">Title *</label>
                <input type="text" placeholder="Book title" value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
              </div>

              <div>
                <label className="field-label">Author *</label>
                <input type="text" placeholder="Author name" value={author} onChange={(e) => setAuthor(e.target.value)} className="field" />
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label className="field-label">Category *</label>
                  {categories.length === 0 ? (
                    <div className="notice-error text-xs">
                      Belum ada kategori. Tambahkan dulu di halaman{" "}
                      <Link href="/books" className="underline font-semibold">Books → Categories</Link>.
                    </div>
                  ) : (
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className="field cursor-pointer">
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="field-label">Price (Rp) *</label>
                  <input type="number" min={1} placeholder="0" value={price} onChange={(e) => setPrice(e.target.value)} className="field" />
                </div>
              </div>

              <div>
                <label className="field-label">Synopsis *</label>
                <textarea
                  placeholder="Sinopsis / deskripsi lengkap buku"
                  rows={6}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className="field resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Link href="/books" className="btn btn-ghost px-6 py-3">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="btn btn-primary px-6 py-3"
          >
            {isSaving ? "Saving..." : isEdit ? "Update Book" : "Save Book"}
          </button>
        </div>
      </form>
    </>
  );
}
