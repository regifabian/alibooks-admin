// Client Supabase untuk Edge Function + pengecekan user yang login.
import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";
import { AppError } from "./http.ts";

/** Client service role (melewati RLS). Hanya boleh dipakai di Edge Function. */
export function createAdminClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

/**
 * Ambil user dari JWT di header Authorization. Tolak 401 kalau tidak valid.
 * WAJIB dipanggil di awal setiap function untuk user: verifikasi JWT bawaan
 * (verify_jwt) dimatikan karena project memakai signing key ES256.
 * https://supabase.com/docs/guides/auth/signing-keys
 */
export async function requireUser(req: Request, db: SupabaseClient): Promise<User> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (token) {
    const { data, error } = await db.auth.getUser(token);
    if (!error && data.user) return data.user;
  }
  throw new AppError(401, "Silakan login terlebih dahulu.");
}
