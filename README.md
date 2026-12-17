# Workshop KMTETI

Platform web resmi **Workshop KMTETI** (Keluarga Mahasiswa Teknik Elektro dan Teknologi Informasi, Universitas Gadjah Mada) untuk pengelolaan informasi pelatihan, pendaftaran peserta, verifikasi commitment fee, Learning Management System (LMS), kompetisi, pencocokan tim, hingga administrasi dan pencadangan data.

## Fitur Utama

- **Portal Publik**: informasi program pelatihan, jadwal acara, dan pendaftaran daring.
- **Pendaftaran & Commitment Fee**: pemilihan program terbuka dari database, unggah bukti pembayaran (maksimal 1 MB, validasi tipe & magic bytes), serta pencegahan pendaftaran ganda.
- **LMS Peserta**: materi pelatihan per sesi (Google Drive & Google Meet), absensi 6 sesi, penugasan, pengumpulan final project, dan unduh sertifikat PDF otomatis bagi peserta yang memenuhi syarat.
- **Kompetisi & Team Match**: informasi kompetisi, pendaftaran lomba, serta pencocokan anggota tim.
- **Dashboard Admin**: verifikasi pembayaran (setujui/tolak + notifikasi email otomatis), pencatatan absensi massal, manajemen konten program/jadwal/pengumuman, pengiriman refund & sertifikat, serta backup manual ke Google Sheets/Drive dan penghapusan data teraudit.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- **Styling**: Tailwind CSS v4, Lucide Icons, Framer Motion
- **Database, Auth & Storage**: Supabase (PostgreSQL, Row-Level Security, Auth, Storage)
- **Email**: Nodemailer (SMTP / Gmail) atau SendGrid Email API
- **Arsip & Materi**: Google Drive API & Google Sheets API
- **Sertifikat**: `pdf-lib`
- **Testing & Quality**: Vitest, React Testing Library, ESLint

## Setup Lokal

### Prasyarat

- Node.js 20+ dan npm
- Proyek [Supabase](https://supabase.com/) aktif
- (Opsional untuk email & backup) akun SMTP/Gmail atau SendGrid serta kredensial Google Drive/Sheets API

### Langkah Instalasi

1. Clone repositori dan instal dependensi:

   ```bash
   git clone <url-repositori>
   cd website-ws-kmteti
   npm ci
   ```

2. Salin contoh variabel lingkungan dan isi sesuai kredensial proyek Anda:

   ```bash
   cp .env.example .env.local
   ```

3. Terapkan seluruh migrasi SQL di `supabase/migrations/` ke database Supabase (lihat bagian Urutan Migrasi di bawah).

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

   Aplikasi dapat diakses di [http://localhost:3000](http://localhost:3000).

## Urutan Migrasi Database (`supabase/migrations`)

Jalankan berkas SQL berikut secara berurutan melalui Supabase SQL Editor atau Supabase CLI:

1. `0001_initial_schema.sql` — skema inti (`profiles`, `programs`, `registrations`, `attendance_records`, `materials`, `final_projects`, `admin_logs`) beserta RLS.
2. `0002_profile_trigger_and_seed.sql` — trigger pembuatan profil otomatis dan policy storage `commitment_proofs`.
3. `0003_security_hardening.sql` — proteksi eskalasi role pada `profiles`.
4. `0004_dashboard_schedule_announcements.sql` — tabel jadwal sesi dan pengumuman.
5. `0005_profile_academic_fields.sql` — kolom akademik tambahan pada `profiles`.
6. `0006_admin_payment_refund_flow.sql` — alasan penolakan, log email, unique index pendaftaran aktif, RLS materi/final project, serta konfigurasi bucket `commitment_proofs` dan `refund_proofs`.
7. `0007_backup_logs.sql` — skema pencatatan audit backup.
8. `0010_assignments.sql` — tabel penugasan dan pengumpulan tugas.
9. `0011_competitions.sql` — tabel kompetisi dan pendaftaran kompetisi.
10. `0012_team_match.sql` — tabel pencocokan tim.
11. `0013_admin_content.sql` — penyesuaian konten admin dan proteksi tautan undangan.
12. `0014_rate_limits.sql` — tabel `rate_limits` (RLS aktif, akses khusus `service_role`) dan fungsi atomik `check_rate_limit`.

## Variabel Lingkungan

Daftar lengkap tersedia di [`.env.example`](.env.example):

| Variabel | Wajib | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Kunci anon publik Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Kunci service role (khusus server-side) |
| `NEXT_PUBLIC_APP_URL` | Ya | Base URL aplikasi untuk callback, tautan sertifikat, dan SEO |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Opsional | Pengiriman email via Gmail SMTP |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Opsional | Pengiriman email via server SMTP kustom |
| `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL` | Opsional | Fallback email melalui SendGrid bila SMTP tidak dikonfigurasi |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` | Opsional | Autentikasi OAuth2 untuk Google Drive & Sheets |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` | Opsional | Autentikasi Service Account untuk Google Drive & Sheets |
| `GOOGLE_DRIVE_ROOT_FOLDER_ID` | Opsional | ID folder root Google Drive untuk materi dan backup |

## Perintah Pengembangan

```bash
npm run dev          # Menjalankan server pengembangan lokal
npm test             # Menjalankan seluruh test suite (Vitest)
npm run lint         # Memeriksa kualitas kode dengan ESLint
npx tsc --noEmit     # Memeriksa tipe TypeScript tanpa menghasilkan output
npm run build        # Membangun aplikasi untuk produksi
npm run start        # Menjalankan hasil build produksi
```

## Struktur Folder

```text
.
├── public/                 # Aset statis (gambar, ikon, QRIS)
├── supabase/
│   └── migrations/         # Skrip migrasi SQL PostgreSQL & kebijakan RLS
├── src/
│   ├── actions/            # Next.js Server Actions untuk seluruh mutasi data
│   ├── app/                # Routing App Router (halaman publik, LMS, admin, API)
│   ├── components/         # Komponen UI bersama
│   ├── data/               # Konstanta tampilan
│   ├── features/           # Modul per domain fitur (admin, lms, programs, dll.)
│   ├── lib/                # Klien layanan (Supabase, email, Google APIs, rate limit, queries)
│   ├── styles/             # Stylesheet pendukung layout dashboard
│   ├── types/              # Definisi tipe TypeScript bersama
│   ├── utils/              # Fungsi utilitas murni (validasi, magic bytes, dll.)
│   ├── proxy.ts            # Proteksi sesi dan penyegaran token autentikasi
│   └── __tests__/          # Unit & integration test (Vitest + Testing Library)
├── next.config.ts          # Konfigurasi Next.js dan HTTP security headers
└── .env.example            # Template variabel lingkungan
```

## Deploy ke Vercel

1. Hubungkan repositori ini ke proyek baru di [Vercel](https://vercel.com/).
2. Pastikan Framework Preset terdeteksi sebagai **Next.js** dengan perintah build default (`npm run build`).
3. Tambahkan seluruh variabel lingkungan dari `.env.example` pada menu **Project Settings → Environment Variables** di Vercel (pastikan `NEXT_PUBLIC_APP_URL` diarahkan ke domain produksi).
4. Pastikan seluruh migrasi pada `supabase/migrations/` telah dijalankan di database Supabase produksi, dan URL callback `<NEXT_PUBLIC_APP_URL>/auth/callback` telah didaftarkan di **Supabase Auth → URL Configuration**.
5. Lakukan deployment; header keamanan HTTP (`HSTS`, `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) diterapkan otomatis melalui `next.config.ts`.
