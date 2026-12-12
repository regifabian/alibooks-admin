# Supabase schema — Ali Books

File di folder `migrations/` berisi SQL yang harus dijalankan **sekali** di
dashboard Supabase supaya fitur sign up / sign in dari app Flutter bisa nyambung
dengan database dan datanya muncul di halaman Customers (admin).

## Cara menjalankan

Project Supabase: `hezkitrixjiemzegtacg`

1. Buka <https://supabase.com/dashboard/project/hezkitrixjiemzegtacg>.
2. Buka menu **SQL Editor** → **New query**.
3. Copy-paste seluruh isi `migrations/0001_customers.sql`, lalu klik **Run**.

Script ini aman dijalankan berulang (idempotent). Yang dilakukannya:

- Membuat tabel `public.customers` (id, username, email, created_at) yang
  merujuk ke `auth.users`.
- Mengaktifkan RLS dan membuat policy supaya tiap user hanya bisa akses barisnya
  sendiri. Admin membaca semua data lewat **service_role key** (server-side),
  yang melewati RLS.
- Membuat trigger `on_auth_user_created` yang otomatis memasukkan satu baris ke
  `customers` tiap kali ada user baru sign up, mengambil username dari
  `user_metadata` (diisi app Flutter saat `signUp`) dan email dari `auth.users`.

## Checkout & Orders

Jalankan juga `migrations/0005_orders.sql` (cara yang sama). Script ini membuat
tabel `public.orders` (dipakai checkout & Transaction History di app, serta
halaman Orders di admin) dan fungsi `cancel_order` untuk pembatalan oleh user.

## Pembayaran Midtrans (Sandbox)

1. Jalankan `migrations/0007_midtrans_payment.sql` di SQL Editor. Kalau `0005`
   dijalankan ulang, jalankan `0007` lagi sesudahnya.
2. Pasang secret `MIDTRANS_SERVER_KEY` dan `MIDTRANS_SIGNATURE_SECRET` dengan
   `supabase secrets set`. Nilainya tidak boleh ditulis di repo.
3. Deploy Edge Functions dari folder `alibooks-admin/`:

   ```bash
   supabase functions deploy create-payment --no-verify-jwt
   supabase functions deploy check-payment --no-verify-jwt
   supabase functions deploy cancel-payment --no-verify-jwt
   supabase functions deploy midtrans-webhook --no-verify-jwt
   ```

4. Pasang Notification URL di Midtrans Dashboard:
   `https://hezkitrixjiemzegtacg.supabase.co/functions/v1/midtrans-webhook`

`--no-verify-jwt` dipakai karena project memakai signing key ES256. User tetap
diperiksa di dalam function lewat `requireUser()` (`_shared/supabase.ts`).

## Supaya sign up langsung masuk tanpa konfirmasi email (opsional, disarankan)

By default Supabase mengaktifkan "Confirm email", jadi setelah sign up user
harus klik link konfirmasi di email sebelum bisa login. Untuk project ini
(belum production), lebih mulus kalau dinonaktifkan:

1. Dashboard → **Authentication** → **Providers** → **Email**.
2. Matikan toggle **Confirm email** → **Save**.

Dengan itu, sign up akan langsung membuat session dan user langsung masuk ke app.
Kalau dibiarkan aktif, app tetap jalan — hanya saja setelah sign up user akan
diberi pesan untuk cek email dulu sebelum sign in.

## Kredensial

URL & anon key diambil dari `.env.local` (sudah dipakai oleh admin & app Flutter).
Service role key **hanya** dipakai server-side di `lib/supabase/admin.ts`.
