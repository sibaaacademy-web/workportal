# Sibaa Academy Work Portal (v1.5.0)

Portal kerja internal terpadu untuk **Sibaa Academy (Lembaga Pelatihan Bahasa Jepang & Persiapan Kerja)** — dibangun dengan Next.js 14, Tailwind CSS, dan Upstash Redis.

## Fitur Utama
- **Multi-User & Hak Akses Berjenjang (`Admin`, `Advisor`, `Staf`)**: Autentikasi berbasis akun & PIN dengan pembatasan hak akses (kelola user, divisi, dokumen, dan backup).
- **Indikator Kehadiran Online (*Real-Time Presence*)**: Memantau siapa saja anggota tim yang sedang aktif/online di portal.
- **Ruang Chat Tim & `@tag` Mentions**: Diskusi internal tim dengan fitur *autocomplete* `@NamaUser`, sorotan mention, serta notifikasi pesan baru.
- **Task & Progress (Bulanan & Tahunan)**: Pelacakan tugas lintas divisi berdasarkan filter Tahun & Bulan, grafik/statistik progres penyelesaian bulanan dan tahunan, serta indikator tenggat waktu.
- **Manajemen Tautan Google Drive & Analitik**: Pencarian dokumen, filter divisi dinamis, filter dokumen baru ditambahkan, serta grafik distribusi kategori/divisi.
- **Timeline Deadline & Hitung Mundur**: Pemantauan jadwal penting dan target operasional Sibaa Academy.
- **Navigasi Sidebar Collapsible**: Panel menu samping yang dapat diperluas atau diperkecil agar area kerja lebih lega.
- **Backup & Restore JSON + Sinkronisasi Upstash Redis**: Penyimpanan otomatis ke Upstash Redis serta fitur ekspor/impor file JSON untuk cadangan data.

## Panduan Upload ke GitHub & Deploy ke Vercel
1. **Ekstrak ZIP** ini dan unggah seluruh isi folder (pastikan `package.json` dan folder `src/` berada di **root utama** repositori `sibaaacademy-web/workportal`).
2. Di dashboard **Vercel** (`Project Settings -> General -> Root Directory`), pastikan kolom *Root Directory* **dikosongkan** (atau diisi `./`), jangan diarahkan ke subfolder lama seperti `sibaa-portal`.
3. Pastikan `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` sudah terpasang di **Vercel -> Settings -> Environment Variables**.

## Akun & PIN Default (Dapat Diubah Admin di Portal)
- **Admin Utama** (Role: `Admin`) — PIN: `9999`
- **Bu Avi** (Role: `Advisor`) — PIN: `2026`
- **Isnandar** (Role: `Admin`) — PIN: `1234`
- **Tiara** (Role: `Staf`) — PIN: `1111`
