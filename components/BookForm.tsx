"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveImageSrc, uploadImage } from "@/lib/images";

type Props = {
  /** Kosong = mode tambah buku. Diisi = mode edit buku dengan id ini. */
  bookId?: string;
};

const inputClass =
  "w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none border border-transparent focus:border-gray-300";

export default function BookForm({ bookId }: Props) {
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
      <div className="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-500 text-sm">
        Memuat form...
      </div>
    );
  }

  return (
    <>
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-5 text-sm">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="bg-white rounded-2xl shadow-sm p-8">
          <div className="flex flex-col md:flex-row gap-10">
            {/* Cover Image: upload + preview */}
            <div className="flex-shrink-0 flex flex-col items-center">
              <label className="block text-sm font-semibold text-gray-800 mb-2 self-start">
                Cover Image *
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-56 h-72 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-3 bg-gray-50 overflow-hidden relative hover:border-gray-400 transition-colors"
                style={shownImage && !previewFailed ? { backgroundColor: "#1a3a2a" } : undefined}
              >
                {shownImage && !previewFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={shownImage}
                    alt="Preview cover"
                    className="w-full h-full object-contain"
                    onError={() => setPreviewFailed(true)}
                  />
                ) : (
                  <>
                    <div className="text-gray-400">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                    </div>
                    <div className="text-center px-4">
                      <div className="font-semibold text-gray-700 text-sm">
                        {previewFailed ? "Gambar tidak bisa dimuat" : "Upload Cover"}
                      </div>
                      <div className="text-gray-400 text-xs mt-0.5">Klik untuk memilih gambar</div>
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
              <div className="mt-3 w-56 flex flex-col gap-1 text-center">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-3 py-2"
                >
                  {shownImage ? "Ganti Gambar" : "Pilih Gambar"}
                </button>
                <span className="text-[11px] text-gray-400 truncate">
                  {imageFile ? imageFile.name : "PNG / JPG / WEBP, maks 5 MB"}
                </span>
              </div>
            </div>

            {/* Form Fields */}
            <div className="flex-1 flex flex-col gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Title *</label>
                <input type="text" placeholder="Book title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Author *</label>
                <input type="text" placeholder="Author name" value={author} onChange={(e) => setAuthor(e.target.value)} className={inputClass} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Category *</label>
                  {categories.length === 0 ? (
                    <div className="text-xs text-red-600 bg-red-50 rounded-xl px-4 py-3">
                      Belum ada kategori. Tambahkan dulu di halaman{" "}
                      <Link href="/books" className="underline font-semibold">Books → Categories</Link>.
                    </div>
                  ) : (
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputClass} cursor-pointer`}>
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Price (Rp) *</label>
                  <input type="number" min={1} placeholder="0" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Synopsis *</label>
                <textarea
                  placeholder="Sinopsis / deskripsi lengkap buku"
                  rows={6}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-5">
          <Link href="/books" className="px-6 py-3 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-3 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
            style={{ backgroundColor: "#1a3a2a" }}
          >
            {isSaving ? "Saving..." : isEdit ? "Update Book" : "Save Book"}
          </button>
        </div>
      </form>
    </>
  );
}
