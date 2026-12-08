# Sibaa Academy Work Portal — v11

Pembaruan dari **sibaa-portal-v10** untuk pusat kendali operasional, manajemen dokumen divisi, penugasan lintas divisi, dan komunikasi tim **Sibaa Academy Yogyakarta**.

## Pembaruan Utama di v11
1. **4 Akun Tim Default + Manajemen User oleh Admin**:
   - **Isnandar** — Manajer Program dan Operasional (`Admin` • Divisi: *Program & Operasional* • PIN: `2026`)
   - **Byan** — Marketing & Sosmed (`Staf` • Divisi: *Marketing & Sosmed* • PIN: `1122`)
   - **Tiara** — Sensei (`Staf` • Divisi: *Akademik & Kurikulum* • PIN: `1111`)
   - **Advisor** — Advisor (`Advisor` • Divisi: *Advisor & Direksi* • PIN: `1234`)
   - **Manajer (Admin)** dapat menambahkan user baru lengkap dengan **Nama User, Jabatan, Role, Divisi, dan PIN**, serta mengelola daftar divisi.
2. **Penugasan per Divisi & Pembatasan Respon**:
   - **Manajer (Admin)** dan **Advisor** dapat memberikan tugas kepada **satu divisi target**.
   - **Hanya anggota dari divisi target tersebut** yang dapat merespon tugas (mengirim catatan respon divisi, memperbarui persentase progres, dan mengubah status tugas). Divisi lain hanya dapat melihat (read-only).
3. **Pembatasan Upload/Tambah File sesuai Divisi User**:
   - Setiap user (`Staf`) hanya dapat menambahkan file/tautan Google Drive ke **divisinya sendiri** (otomatis terkunci sesuai divisi user yang login).
4. **Sistem Online User Real-Time**:
   - Status kehadiran online/offline seluruh user diperbarui otomatis melalui heartbeat ke Upstash Redis dan tampil di sidebar maupun ruang chat.
5. **Room Chat Identitas Otomatis + `@Tag` User**:
   - Identitas pengirim otomatis mengikuti akun yang sedang login (tanpa perlu tombol konfirmasi identitas manual).
   - Mendukung fitur `@tag` user dengan *autocomplete* dan sorotan notifikasi *mention*.
6. **Timeline Deadline Pekerjaan (Admin & Advisor)**:
   - Advisor dan Admin dapat membuat dan mengelola *timeline deadline* untuk seluruh divisi.

## Cara Upload ke GitHub & Vercel
1. Ekstrak file ZIP ini dan pastikan isi folder (`package.json`, `src/`, `next.config.mjs`, dll.) berada di **root utama** repositori `sibaaacademy-web/workportal`.
2. Di **Vercel -> Project Settings -> General**, pastikan kolom **Root Directory** dikosongkan (`./`).
3. Pastikan `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` terisi di Environment Variables Vercel.
