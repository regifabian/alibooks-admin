import type { SupabaseClient } from "@supabase/supabase-js";

/** Bucket Supabase Storage untuk gambar buku & kategori. */
export const IMAGE_BUCKET = "alibooks-images";

/**
 * Ubah nilai image_url di database menjadi src yang bisa dipakai <img>.
 * - URL penuh (hasil upload ke Storage) dipakai apa adanya.
 * - Path asset Flutter (mis. "alibooks/buku/x.png") dilayani dari /public.
 */
export function resolveImageSrc(src?: string | null): string {
  if (!src) return "";
  const s = src.trim();
  if (!s) return "";
  if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("blob:") || s.startsWith("data:")) {
    return s;
  }
  return s.startsWith("/") ? s : `/${s}`;
}

/** Upload file gambar ke Storage, kembalikan public URL-nya. */
export async function uploadImage(
  supabase: SupabaseClient,
  file: File,
  folder: "books" | "categories"
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar (PNG, JPG, WEBP).");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Ukuran gambar maksimal 5 MB.");
  }
  const ext = (file.name.split(".").pop() || "png").toLowerCase();
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    throw new Error(
      "Gagal upload gambar: " +
        error.message +
        ". Pastikan SQL 0004_categories_addresses_storage.sql sudah dijalankan."
    );
  }
  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

/**
 * Warna default kategori berdasarkan huruf pertama nama kategori.
 * HARUS sama dengan palet di Flutter (lib/models/category_model.dart).
 */
export const CATEGORY_PALETTE = [
  "#183C25", "#2E7D32", "#00796B", "#0277BD", "#3949AB", "#6A1B9A",
  "#AD1457", "#C62828", "#EF6C00", "#F9A825", "#5D4037", "#455A64",
];

export function categoryColor(name: string): string {
  const ch = (name.trim().toUpperCase().charCodeAt(0) || 65) - 65;
  const idx = ((ch % CATEGORY_PALETTE.length) + CATEGORY_PALETTE.length) % CATEGORY_PALETTE.length;
  return CATEGORY_PALETTE[idx];
}

export type CategoryRow = {
  id: number;
  name: string;
  image_url: string;
  show_on_home: boolean;
  sort_order: number;
};
