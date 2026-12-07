-- ============================================================
-- Ali Books — Schema Supabase (Tabel Books & Seed Data Awal)
-- ------------------------------------------------------------
-- Cara menjalankan:
--   1. Buka dashboard Supabase (https://supabase.com/dashboard/project/hezkitrixjiemzegtacg)
--   2. Buka menu SQL Editor di sidebar kiri
--   3. Klik "New query", paste seluruh isi file ini, lalu klik "Run".
-- ============================================================

-- 1. Buat tabel books jika belum ada, atau sesuaikan kolomnya jika sudah ada
CREATE TABLE IF NOT EXISTS public.books (
  id          BIGSERIAL PRIMARY KEY,
  title       TEXT NOT NULL DEFAULT '',
  author      TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL DEFAULT 'Mindset',
  price       NUMERIC NOT NULL DEFAULT 0,
  image_url   TEXT NOT NULL DEFAULT '',
  synopsis    TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tambahkan kolom jika tabel books sebelumnya sudah ada tapi belum memiliki kolom-kolom ini
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS author TEXT NOT NULL DEFAULT '';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Mindset';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS price NUMERIC NOT NULL DEFAULT 0;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS synopsis TEXT NOT NULL DEFAULT '';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 2. Aktifkan RLS dan buat policy publik (anon & authenticated bisa baca, admin/semua bisa kelola)
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "books_select_policy" ON public.books;
DROP POLICY IF EXISTS "books_insert_policy" ON public.books;
DROP POLICY IF EXISTS "books_update_policy" ON public.books;
DROP POLICY IF EXISTS "books_delete_policy" ON public.books;

CREATE POLICY "books_select_policy" ON public.books FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "books_insert_policy" ON public.books FOR INSERT TO authenticated, anon WITH CHECK (true);
CREATE POLICY "books_update_policy" ON public.books FOR UPDATE TO authenticated, anon USING (true) WITH CHECK (true);
CREATE POLICY "books_delete_policy" ON public.books FOR DELETE TO authenticated, anon USING (true);

GRANT ALL ON public.books TO authenticated, service_role, anon;
GRANT USAGE, SELECT ON SEQUENCE public.books_id_seq TO authenticated, service_role, anon;

-- 3. Masukkan 9 data buku awal dari Flutter ke database (jika belum ada)
INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Atomic Habits', 'James Clear', 'Productivity', 108000, 'alibooks/buku/atomic-habits.png',
       'Atomic Habits karya James Clear adalah buku pengembangan diri yang membahas bagaimana perubahan kecil (atomis) yang dilakukan secara konsisten dapat menghasilkan perubahan besar dalam hidup. Melalui kerangka Four Laws of Behavior Change, Clear menjelaskan cara membangun kebiasaan baik dan menghilangkan kebiasaan buruk secara efektif.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Atomic Habits');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Filosofi Teras', 'Henry Manampiring', 'Mindset', 95000, 'alibooks/buku/filosofi-teras.png',
       'Filosofi Teras adalah pengantar filsafat Stoa (Stoisisme) yang dikemas secara praktis dan relevan untuk mengatasi kekhawatiran, overthinking, serta emosi negatif dalam kehidupan sehari-hari.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Filosofi Teras');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Bicara Ada Seninya', 'Larry King', 'Communication', 85000, 'alibooks/buku/bicara-ada-seninya.png',
       'Bicara Ada Seninya membagikan rahasia komunikasi efektif dari sang maestro wawancara legendaris, bagaimana berbicara dengan percaya diri kepada siapa saja, kapan saja, dan dalam situasi apa saja.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Bicara Ada Seninya');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Bodo Amat', 'Mark Manson', 'Mindset', 89000, 'alibooks/buku/bodo-amat.png',
       'Sebuah Seni untuk Bersikap Bodo Amat adalah panduan realistis untuk fokus pada hal-hal yang benar-benar bermakna dalam hidup, dan melepaskan tekanan untuk selalu merasa positif di segala situasi.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Bodo Amat');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Berani Tidak Disukai', 'Ichiro Kishimi', 'Mindset', 99000, 'alibooks/buku/berani-tidak-disukai.png',
       'Berani Tidak Disukai mengupas psikologi Alfred Adler melalui dialog filosofis tentang bagaimana membebaskan diri dari ekspektasi orang lain dan menemukan kebahagiaan sejati.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Berani Tidak Disukai');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Psychology of Money', 'Morgan Housel', 'Finance', 115000, 'alibooks/buku/psychology-of-money.png',
       'The Psychology of Money mengajarkan bahwa kesuksesan finansial bukan hanya soal kepintaran matematika atau rumus keuangan, melainkan tentang bagaimana perilaku dan psikologi kita memperlakukan uang.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Psychology of Money');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Think and Grow Rich', 'Napoleon Hill', 'Finance', 79000, 'alibooks/buku/think-and-grow-rich.png',
       'Karya klasik legendaris tentang rahasia keberhasilan dan kekayaan dari tokoh-tokoh paling sukses di dunia, berlandaskan kekuatan pikiran, tekad, dan rencana yang terorganisir.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Think and Grow Rich');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'Thinking Fast and Slow', 'Daniel Kahneman', 'Productivity', 125000, 'alibooks/buku/thinking-fast-and-slow.png',
       'Pemenang Nobel Daniel Kahneman membedah dua sistem yang mengendalikan cara berpikir manusia: Sistem 1 yang cepat dan intuitif, serta Sistem 2 yang lambat, logis, dan analitis.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'Thinking Fast and Slow');

INSERT INTO public.books (title, author, category, price, image_url, synopsis)
SELECT 'How to Win Friends', 'Dale Carnegie', 'Communication', 92000, 'alibooks/buku/win-friends.png',
       'Panduan abadi hubungan antarmanusia dan pengaruh interpersonal yang telah membantu jutaan orang meraih kesuksesan dalam bisnis maupun kehidupan pribadi.'
WHERE NOT EXISTS (SELECT 1 FROM public.books WHERE title = 'How to Win Friends');
