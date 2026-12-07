"use server";

import { refresh } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Hapus akun customer secara permanen (akun login Supabase Auth).
 * Data milik customer (profil customers, alamat, wishlist, pesanan)
 * ikut terhapus otomatis karena semua tabel memakai ON DELETE CASCADE.
 */
export async function deleteCustomer(userId: string): Promise<{ error?: string }> {
  if (!userId) return { error: "ID customer tidak valid." };

  const supabase = createAdminClient();

  // Hapus foto profil customer di storage (best effort, abaikan kalau gagal).
  try {
    const { data: files } = await supabase.storage.from("avatars").list(userId);
    if (files && files.length > 0) {
      await supabase.storage
        .from("avatars")
        .remove(files.map((f) => `${userId}/${f.name}`));
    }
  } catch {}

  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) return { error: error.message };

  refresh();
  return {};
}
