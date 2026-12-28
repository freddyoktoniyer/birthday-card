# Undangan Digital Ulang Tahun ke-65

Undangan personal per tamu dengan konfirmasi kehadiran, dan panel admin untuk mengelola tamu, melihat jumlah hadir, serta membagikan tautan lewat WhatsApp.

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, shadcn/ui, Framer Motion, Supabase.

| Alamat | Isi |
|---|---|
| `/invite/[token]` | Undangan milik satu tamu |
| `/admin/dashboard` | Ringkasan dan total orang hadir |
| `/admin/guests` | Tambah, ubah, hapus, bagikan undangan |
| `/admin/rsvps` | Daftar konfirmasi dan unduh CSV |
| `/admin/settings` | Data acara dan status terbit |

## 1. Siapkan Supabase

1. Buat proyek di [supabase.com](https://supabase.com), sebaiknya region Singapore.
2. Jalankan migrasi dengan salah satu cara:
   - **SQL Editor**: tempel seluruh isi `supabase/migrations/20261228000001_init.sql`, lalu Run.
   - **Supabase CLI**: `npx supabase login`, `npx supabase init`, `npx supabase link --project-ref <ref>`, lalu `npx supabase db push`.
3. **Authentication → Users → Add user**: buat akun admin dengan email dan kata sandi, centang *Auto Confirm User*.
4. Daftarkan akun itu sebagai admin lewat SQL Editor. Akun yang tidak terdaftar di sini tidak bisa membuka data apa pun:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'email-admin@contoh.com';
   ```

5. Disarankan: matikan *Allow new users to sign up* di pengaturan Authentication.

## 2. Variabel lingkungan

Salin `.env.example` menjadi `.env`.

| Nama | Nilai |
|---|---|
| `SUPABASE_URL` | URL proyek |
| `SUPABASE_ANON_KEY` | Publishable / anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret / service_role key. Rahasia, hanya dibaca server |
| `SITE_URL` | Alamat situs, mis. `https://undangan.contoh.com`. Dipakai di tautan undangan dan pratinjau WhatsApp |

## 3. Jalankan secara lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000/admin/login`.

## 4. Deploy ke Vercel

1. Unggah folder ini ke repositori Git, lalu impor di Vercel (framework terdeteksi otomatis).
2. Isi keempat variabel di atas untuk Production, dengan `SITE_URL` berisi domain final.
3. Deploy. Setelah mengubah `SITE_URL`, deploy ulang.
4. Pilih region Function yang dekat dengan database, mis. Singapore (`sin1`).

## 5. Sebelum membagikan undangan

1. Isi data acara di **Pengaturan**, lalu aktifkan **Terbitkan undangan**. Selama masih ada teks `[contoh]` atau tanggal kosong, undangan tidak bisa diterbitkan.
2. Tambahkan tamu di **Tamu**, periksa lewat ikon pratinjau, lalu tekan **WhatsApp** dan pilih kontaknya.

## Pengujian

```bash
npm test            # skema, constraint, RLS, dan logika (Postgres tertanam, tanpa Supabase)
npm run typecheck
npm run lint
```

Tes browser mengubah pengaturan acara dan menambah tamu, jadi **jangan arahkan ke database produksi**. Jalankan aplikasi dengan proyek Supabase khusus uji, lalu:

```bash
npx playwright install chromium
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run test:e2e
```

## Catatan keamanan

- Peran `anon` tidak punya akses ke tabel maupun fungsi. Undangan publik hanya dilayani server lewat `get_invitation` dan `submit_rsvp`, yang tidak mengembalikan ID internal.
- Halaman dan aksi admin memeriksa `is_admin()` di server, dan RLS memeriksanya lagi di database.
- Satu RSVP per undangan serta batas jumlah orang dijaga oleh constraint dan trigger database.
- Pengiriman RSVP dibatasi 10 kali per undangan dan 60 kali per alamat IP setiap 10 menit.
- Siapa pun yang memegang tautan undangan dapat mengisi konfirmasinya. Bila tautan bocor, gunakan **Buat tautan baru** di halaman Tamu.
