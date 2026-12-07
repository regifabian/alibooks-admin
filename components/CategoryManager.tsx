"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CategoryRow, uploadImage } from "@/lib/images";
import CategoryImage from "@/components/CategoryImage";

type Props = {
  categories: CategoryRow[];
  bookCounts: Record<string, number>;
};

type FormState = {
  id: number | null;
  originalName: string;
  name: string;
  imageUrl: string;
  showOnHome: boolean;
  file: File | null;
  previewUrl: string;
};

const emptyForm: FormState = {
  id: null,
  originalName: "",
  name: "",
  imageUrl: "",
  showOnHome: true,
  file: null,
  previewUrl: "",
};

export default function CategoryManager({ categories, bookCounts }: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [form, setForm] = useState<FormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (form?.previewUrl) URL.revokeObjectURL(form.previewUrl);
    };
  }, [form?.previewUrl]);

  const openAdd = () => {
    setErrorMsg("");
    setForm({ ...emptyForm });
  };

  const openEdit = (cat: CategoryRow) => {
    setErrorMsg("");
    setForm({
      id: cat.id,
      originalName: cat.name,
      name: cat.name,
      imageUrl: cat.image_url ?? "",
      showOnHome: cat.show_on_home,
      file: null,
      previewUrl: "",
    });
  };

  const handlePickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !form) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("File harus berupa gambar (PNG, JPG, WEBP).");
      return;
    }
    setErrorMsg("");
    setForm({ ...form, file, previewUrl: URL.createObjectURL(file) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const name = form.name.trim();
    if (!name) {
      setErrorMsg("Nama kategori wajib diisi.");
      return;
    }
    const duplicate = categories.some(
      (c) => c.id !== form.id && c.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      setErrorMsg(`Kategori "${name}" sudah ada.`);
      return;
    }

    setIsSaving(true);
    setErrorMsg("");
    try {
      let imageUrl = form.imageUrl.trim();
      if (form.file) imageUrl = await uploadImage(supabase, form.file, "categories");

      if (form.id == null) {
        const maxOrder = categories.reduce((m, c) => Math.max(m, c.sort_order), 0);
        const { error } = await supabase.from("categories").insert([
          { name, image_url: imageUrl, show_on_home: form.showOnHome, sort_order: maxOrder + 1 },
        ]);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("categories")
          .update({ name, image_url: imageUrl, show_on_home: form.showOnHome })
          .eq("id", form.id);
        if (error) throw error;

        // Nama berubah → ikut ubah kategori di semua buku.
        if (name !== form.originalName) {
          const { error: bookErr } = await supabase
            .from("books")
            .update({ category: name })
            .eq("category", form.originalName);
          if (bookErr) throw bookErr;
        }
      }
      setForm(null);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan kategori.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleHome = async (cat: CategoryRow) => {
    setBusyId(cat.id);
    setErrorMsg("");
    const { error } = await supabase
      .from("categories")
      .update({ show_on_home: !cat.show_on_home })
      .eq("id", cat.id);
    setBusyId(null);
    if (error) setErrorMsg("Gagal mengubah tampilan beranda: " + error.message);
    else router.refresh();
  };

  const handleDelete = async (cat: CategoryRow) => {
    const count = bookCounts[cat.name] ?? 0;
    if (count > 0) {
      alert(
        `Kategori "${cat.name}" masih dipakai ${count} buku.\n` +
          "Pindahkan buku-buku itu ke kategori lain dulu sebelum menghapus kategori ini."
      );
      return;
    }
    if (!confirm(`Yakin ingin menghapus kategori "${cat.name}"?`)) return;
    setBusyId(cat.id);
    setErrorMsg("");
    const { error } = await supabase.from("categories").delete().eq("id", cat.id);
    setBusyId(null);
    if (error) setErrorMsg("Gagal menghapus kategori: " + error.message);
    else router.refresh();
  };

  const formImage = form ? form.previewUrl || form.imageUrl : "";
  const homeCount = categories.filter((c) => c.show_on_home).length;

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
      <div className="flex items-start justify-between mb-4 gap-4">
        <div>
          <h2 className="text-lg font-bold" style={{ color: "#1a3a2a" }}>
            Categories
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {categories.length} kategori · {homeCount} tampil di beranda app. Kategori tanpa foto
            memakai gambar default sesuai huruf awal.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-semibold shadow-sm hover:opacity-95 flex-shrink-0"
          style={{ backgroundColor: "#1a3a2a" }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Category
        </button>
      </div>

      {errorMsg && !form && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
          {errorMsg}
        </div>
      )}

      {categories.length === 0 ? (
        <div className="text-sm text-gray-500 py-6 text-center">
          Belum ada kategori. Pastikan SQL <code className="bg-gray-100 px-1 rounded">0004_categories_addresses_storage.sql</code> sudah dijalankan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {categories.map((cat) => {
            const count = bookCounts[cat.name] ?? 0;
            const busy = busyId === cat.id;
            return (
              <div key={cat.id} className={`border border-gray-200 rounded-xl p-3 flex flex-col gap-3 ${busy ? "opacity-60" : ""}`}>
                <div className="flex items-center gap-3">
                  <CategoryImage src={cat.image_url} name={cat.name} size={44} />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-gray-900 truncate">{cat.name}</div>
                    <div className="text-xs text-gray-500">{count} buku</div>
                  </div>
                </div>
                <label className="flex items-center justify-between text-xs text-gray-600 cursor-pointer select-none">
                  Tampil di beranda
                  <button
                    type="button"
                    role="switch"
                    aria-checked={cat.show_on_home}
                    disabled={busy}
                    onClick={() => toggleHome(cat)}
                    className="relative w-9 h-5 rounded-full transition-colors"
                    style={{ backgroundColor: cat.show_on_home ? "#1a3a2a" : "#d1d5db" }}
                  >
                    <span
                      className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all"
                      style={{ left: cat.show_on_home ? 18 : 2 }}
                    />
                  </button>
                </label>
                <div className="flex items-center gap-4 border-t border-gray-100 pt-2">
                  <button type="button" onClick={() => openEdit(cat)} className="text-xs font-semibold text-gray-700 hover:text-gray-900">
                    Edit
                  </button>
                  <button type="button" disabled={busy} onClick={() => handleDelete(cat)} className="text-xs font-semibold text-red-500 hover:text-red-700">
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal form tambah / edit kategori */}
      {form && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => !isSaving && setForm(null)}>
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
          >
            <h3 className="text-lg font-bold mb-4" style={{ color: "#1a3a2a" }}>
              {form.id == null ? "Add Category" : "Edit Category"}
            </h3>

            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-xs">
                {errorMsg}
              </div>
            )}

            <label className="block text-sm font-semibold text-gray-800 mb-2">Nama Kategori *</label>
            <input
              type="text"
              autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="mis. Mindset"
              className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none border border-transparent focus:border-gray-300 mb-4"
            />

            <label className="block text-sm font-semibold text-gray-800 mb-2">
              Foto Kategori <span className="font-normal text-gray-400">(opsional)</span>
            </label>
            <div className="flex items-center gap-4 mb-4">
              <CategoryImage src={formImage} name={form.name || "?"} size={64} />
              <div className="flex flex-col gap-1.5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-3 py-2"
                  >
                    {formImage ? "Ganti Foto" : "Upload Foto"}
                  </button>
                  {formImage && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, file: null, previewUrl: "", imageUrl: "" })}
                      className="text-xs font-semibold text-red-500 hover:bg-red-50 rounded-lg px-3 py-2"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
                <span className="text-[11px] text-gray-400">
                  Tanpa foto → pakai gambar default (huruf awal kategori).
                </span>
              </div>
              <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePickFile} />
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-700 mb-6 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.showOnHome}
                onChange={(e) => setForm({ ...form, showOnHome: e.target.checked })}
                className="w-4 h-4 accent-[#1a3a2a]"
              />
              Tampilkan di beranda app
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setForm(null)}
                className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: "#1a3a2a" }}
              >
                {isSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
