---
title: Penjelasan Halaman Admin Ali Books
tags: [alibooks, admin, ui]
---

# Penjelasan Halaman Admin Ali Books

Dokumen ini menjelaskan setiap halaman di panel admin Ali Books: seperti apa tampilannya, untuk apa halaman itu dipakai, dan apa saja yang dilakukan admin di dalamnya. Semua isi halaman di prototype masih data contoh (palsu).

## Gambaran umum

Panel admin adalah website untuk pengelola toko. Pembeli memakai app Flutter, sedangkan admin memakai website ini. Keduanya membaca dan menulis ke database yang sama, jadi buku yang ditambah admin akan langsung muncul di app pembeli.

**Tampilan yang sama di semua halaman**

- Di sisi kiri ada menu panjang berwarna hijau tua (sidebar). Bagian atasnya berisi logo dan tulisan "Ali Books - Admin Panel".
- Di bawah logo ada lima menu: **Dashboard**, **Books**, **Categories**, **Orders**, dan **Customers**. Menu halaman yang sedang dibuka ditandai dengan latar yang lebih terang dan ikon hijau menyala.
- Di sisi kanan ada area isi halaman dengan latar abu-abu. Bagian paling atasnya selalu berisi judul halaman, penjelasan singkat, dan tombol aksi utama (kalau ada).
- Isi halaman ditaruh di kartu putih supaya mudah dibedakan dari latar. Warna dan fontnya sama dengan app Flutter.

**Yang sengaja tidak ada:** halaman login dan tombol logout. Untuk sekarang, halaman ini hanya dibuat sebagai tampilan admin.

---

## 1. Dashboard

**Layout**

Halaman pertama yang dilihat admin. Bagian atas berisi empat kartu angka yang berjajar. Di bawahnya ada dua blok: tabel di sebelah kiri dan grafik batang di sebelah kanan.

**Fungsi**

Memberi gambaran cepat kondisi toko tanpa harus membuka halaman lain.

**Isi dan aktivitas**

- **Kartu angka**: total buku, jumlah customer, total pesanan, dan jumlah pesanan yang masih menunggu diproses (pending).
- **Recent Orders**: lima pesanan terbaru lengkap dengan nama customer, total, dan status.
- **Books per Category**: batang horizontal yang menunjukkan kategori mana yang bukunya paling banyak.
- Aktivitas admin di sini hanya **melihat**. Kalau ada pesanan pending yang banyak, admin tahu harus pindah ke halaman Orders.

---

## 2. Books

**Layout**

Bagian atas berisi kolom pencarian dan pilihan filter kategori. Di bawahnya ada tabel daftar buku. Setiap baris menampilkan gambar cover kecil, judul, nama penulis, kategori, harga, dan tombol **Edit** dan **Delete**. Di bawah tabel ada keterangan jumlah buku dan tombol Prev dan Next untuk pindah halaman. Tombol **Add Book** ada di pojok kanan atas.

**Fungsi**

Tempat mengelola semua buku yang dijual di toko. Inilah halaman yang paling sering dipakai admin.

**Aktivitas**

- Mencari buku berdasarkan judul lewat kolom pencarian.
- Menyaring daftar buku berdasarkan kategori.
- Menekan **Add Book** untuk menambah buku baru (membuka halaman Add Book).
- Menekan **Edit** untuk mengubah data buku, misalnya harga atau sinopsis.
- Menekan **Delete** untuk menghapus buku dari toko.
- Pindah antar halaman daftar kalau bukunya banyak.

---

## 3. Add Book (dan Edit Book)

**Layout**

Satu kartu besar dengan dua sisi. Di sebelah kiri ada kotak putus-putus untuk mengunggah gambar cover. Di sebelah kanan ada formulir: judul, penulis, kategori (pilihan), harga, dan sinopsis (kolom teks besar). Di bawah kartu ada tombol **Cancel** dan **Save Book**.

**Fungsi**

Memasukkan buku baru ke toko. Halaman Edit Book tampilannya sama, hanya saja kolomnya sudah terisi data buku yang dipilih.

**Aktivitas**

- Memilih file gambar cover (JPG atau PNG, maksimal 2 MB).
- Mengisi judul, penulis, harga, dan sinopsis.
- Memilih kategori dari daftar yang sudah dibuat di halaman Categories. Jadi kategori harus ada dulu sebelum buku bisa dimasukkan ke dalamnya.
- Menekan **Save Book** untuk menyimpan, atau **Cancel** untuk batal dan kembali ke daftar buku.

---

## 4. Categories

**Layout**

Dibagi dua kolom. Di kiri ada tabel kategori dengan kolom nama, jumlah buku, dan tombol aksi. Di kanan ada kartu kecil **Add Category** berisi satu kolom nama dan satu tombol.

**Fungsi**

Mengatur pengelompokan buku, misalnya Mindset, Communication, Productivity, dan Finance. Kategori inilah yang muncul sebagai filter di app pembeli.

**Aktivitas**

- Menambah kategori baru lewat kartu di sebelah kanan.
- Mengubah nama kategori dengan tombol **Edit**.
- Menghapus kategori dengan tombol **Delete**. Tombol ini hanya aktif untuk kategori yang belum punya buku. Kategori yang masih berisi buku tidak bisa dihapus, supaya tidak ada buku yang kehilangan kategorinya.

---

## 5. Orders

**Layout**

Di atas ada deretan filter status: All, Pending Payment, Processing, Completed, Cancelled, dan Expired. Di bawahnya ada tabel pesanan dengan kolom nomor pesanan, nama customer, jumlah item, total, pembayaran, tanggal, dan status.

**Fungsi**

Mengelola pesanan yang masuk. Pembayaran dikonfirmasi otomatis oleh Midtrans. Admin memproses pesanan yang sudah dibayar (Processing), lalu menandainya selesai. Status inilah yang dilihat pembeli di halaman Transaction History di app mereka.

**Aktivitas**

- Menyaring pesanan berdasarkan status.
- Melihat siapa yang memesan, berapa item, berapa total, dan kapan.
- Mengubah pesanan dari **Processing** menjadi **Completed** lewat tombol Selesai. Admin tidak bisa menandai pesanan sebagai lunas.
- Melihat tanda **Dibayar setelah dibatalkan, perlu refund manual** pada pesanan yang uangnya harus dikembalikan.

---

## 6. Customers

**Layout**

Bagian atas berisi kolom pencarian dan catatan kecil bahwa halaman ini hanya untuk dilihat. Di bawahnya ada tabel dengan kolom nama (dengan lingkaran inisial), email, tanggal bergabung, dan jumlah pesanan.

**Fungsi**

Melihat siapa saja yang sudah mendaftar di app. Halaman ini bersifat **lihat saja** karena data pribadi pembeli sebaiknya tidak diubah oleh admin.

**Aktivitas**

- Mencari customer berdasarkan nama.
- Melihat tanggal bergabung dan seberapa sering customer memesan.

---

## Alur kerja admin sehari-hari

1. Buka **Categories**, buat kategori kalau belum ada.
2. Buka **Books**, tekan **Add Book**, isi data dan cover, lalu simpan. Buku langsung bisa dilihat pembeli di app.
3. Saat ada pesanan masuk (lihat angka pending di **Dashboard**), buka **Orders** dan ubah statusnya sesuai perkembangan.
4. Sesekali cek **Customers** untuk melihat siapa saja yang baru bergabung.

## Catatan

- Semua data di prototype (nama, email, harga, tanggal) hanya contoh.
- Fitur seperti login admin, laporan penjualan, dan stok buku belum dibuat. Fitur itu bisa ditambah nanti kalau dibutuhkan.
