-- ============================================================
-- Ali Books — Edit Profil (foto profil, username, email)
-- ------------------------------------------------------------
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Aman dijalankan berulang.
-- ============================================================

-- 1. Kolom foto profil di tabel customers.
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- 2. Fungsi untuk user mengubah username & email miliknya sendiri.
--    Email diubah langsung (tanpa email konfirmasi), sama seperti sign up
--    yang juga otomatis terkonfirmasi.
CREATE OR REPLACE FUNCTION public.update_my_profile(
  p_username   TEXT,
  p_email      TEXT,
  p_avatar_url TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid      UUID := auth.uid();
  v_username TEXT := btrim(COALESCE(p_username, ''));
  v_email    TEXT := lower(btrim(COALESCE(p_email, '')));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Silakan login terlebih dahulu.';
  END IF;
  IF v_username = '' THEN
    RAISE EXCEPTION 'Username tidak boleh kosong.';
  END IF;
  IF position('@' IN v_username) > 0 THEN
    RAISE EXCEPTION 'Username tidak boleh mengandung karakter @.';
  END IF;
  IF v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    RAISE EXCEPTION 'Format email tidak valid.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.customers
             WHERE lower(username) = lower(v_username) AND id <> v_uid) THEN
    RAISE EXCEPTION 'Username sudah dipakai akun lain.';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users
             WHERE lower(email) = v_email AND id <> v_uid) THEN
    RAISE EXCEPTION 'Email sudah dipakai akun lain.';
  END IF;

  UPDATE auth.users
     SET email = v_email,
         email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
         raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb)
                              || jsonb_build_object('username', v_username,
                                                    'email', v_email),
         updated_at = NOW()
   WHERE id = v_uid;

  UPDATE auth.identities
     SET identity_data = identity_data || jsonb_build_object('email', v_email),
         updated_at = NOW()
   WHERE user_id = v_uid AND provider = 'email';

  UPDATE public.customers
     SET username   = v_username,
         email      = v_email,
         avatar_url = COALESCE(p_avatar_url, avatar_url)
   WHERE id = v_uid;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_my_profile(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_profile(TEXT, TEXT, TEXT) TO authenticated;

-- 3. Storage bucket untuk foto profil. Tiap user hanya bisa mengunggah /
--    mengubah / menghapus file di foldernya sendiri ({user_id}/...).
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "avatars_read"   ON storage.objects;
DROP POLICY IF EXISTS "avatars_insert" ON storage.objects;
DROP POLICY IF EXISTS "avatars_update" ON storage.objects;
DROP POLICY IF EXISTS "avatars_delete" ON storage.objects;

CREATE POLICY "avatars_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY "avatars_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars'
              AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "avatars_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars'
         AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'avatars'
              AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "avatars_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars'
         AND (storage.foldername(name))[1] = auth.uid()::text);
