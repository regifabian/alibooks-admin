import { createClient } from '@supabase/supabase-js'

/**
 * Client Supabase dengan service_role key.
 *
 * HANYA untuk dipakai di server (Next.js Server Components, Route Handlers,
 * Server Actions). service_role melewati RLS, jadi admin bisa membaca semua
 * data customer lewat client ini.
 *
 * JANGAN pernah import file ini dari Client Component ('use client').
 * service_role key tidak boleh bocor ke browser. Untuk akses dari browser,
 * pakai lib/supabase/client.ts yang memakai anon/publishable key.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diset di environment.'
    )
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      // Client server: tidak perlu menyimpan session / refresh token otomatis.
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
