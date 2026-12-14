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
    <div className="card mb-8 p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="card-title">
            Categories
          </h2>
          <p className="mt-1 text-xs text-sage">
            {categories.length} kategori · {homeCount} tampil di beranda app. Kategori tanpa foto
            memakai gambar default sesuai huruf awal.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="btn btn-primary"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Category
        </button>
      </div>

      {errorMsg && !form && (
        <div className="notice-error mb-4">
          {errorMsg}
        </div>
      )}

      {categories.length === 0 ? (
        <div className="card-message">
          Belum ada kategori. Pastikan SQL <code className="rounded bg-page px-1">0004_categories_addresses_storage.sql</code> sudah dijalankan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const count = bookCounts[cat.name] ?? 0;
            const busy = busyId === cat.id;
            return (
              <div key={cat.id} className={`flex flex-col gap-4 rounded-card bg-page/70 p-4 transition-opacity ${busy ? "opacity-60" : ""}`}>
                <div className="flex items-center gap-3">
                  <CategoryImage src={cat.image_url} name={cat.name} size={44} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{cat.name}</div>
                    <div className="text-xs text-sage">{count} buku</div>
                  </div>
                </div>
                <label className="flex items-center justify-between cursor-pointer text-xs text-sage select-none">
                  Tampil di beranda
                  <button
                    type="button"
                    role="switch"
                    aria-checked={cat.show_on_home}
                    disabled={busy}
                    onClick={() => toggleHome(cat)}
                    className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                      cat.show_on_home ? "bg-brand" : "bg-[#b9c7be]"
                    }`}
                  >
                    <span
                      className="absolute top-1 h-4 w-4 rounded-full bg-white transition-all duration-200"
                      style={{ left: cat.show_on_home ? 24 : 4 }}
                    />
                  </button>
                </label>
                <div className="-mx-2 -mb-1 flex items-center gap-1">
                  <button type="button" onClick={() => openEdit(cat)} className="btn btn-sm btn-ghost">
                    Edit
                  </button>
                  <button type="button" disabled={busy} onClick={() => handleDelete(cat)} className="btn btn-sm btn-danger-ghost">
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
        <div className="modal-backdrop" onClick={() => !isSaving && setForm(null)}>
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="modal-panel max-w-md"
          >
            <h3 className="card-title mb-5 text-xl">
              {form.id == null ? "Add Category" : "Edit Category"}
            </h3>

            {errorMsg && (
              <div className="notice-error mb-4 px-4 py-3 text-xs">
                {errorMsg}
              </div>
            )}

            <label className="field-label">Nama Kategori *</label>
            <input
              type="text"
              autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="mis. Mindset"
              className="field mb-5"
            />

            <label className="field-label">
              Foto Kategori <span className="font-normal text-sage">(opsional)</span>
            </label>
            <div className="mb-5 flex items-center gap-4 rounded-inner border-2 border-dashed border-moss/60 bg-page/60 p-4">
              <CategoryImage src={formImage} name={form.name || "?"} size={64} />
              <div className="flex flex-col gap-1.5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-sm btn-soft"
                  >
                    {formImage ? "Ganti Foto" : "Upload Foto"}
                  </button>
                  {formImage && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, file: null, previewUrl: "", imageUrl: "" })}
                      className="btn btn-sm btn-danger-ghost"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
                <span className="text-xs text-sage">
                  Tanpa foto → pakai gambar default (huruf awal kategori).
                </span>
              </div>
              <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePickFile} />
            </div>

            <label className="flex items-center gap-2 mb-6 cursor-pointer text-sm select-none">
              <input
                type="checkbox"
                checked={form.showOnHome}
                onChange={(e) => setForm({ ...form, showOnHome: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              Tampilkan di beranda app
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setForm(null)}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="btn btn-primary"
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
