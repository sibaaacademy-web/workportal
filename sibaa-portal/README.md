# Sibaa Academy — Internal Workspace Portal (v1.3)

Portal tautan internal (*private workspace hub*) untuk staf dan manajemen **Sibaa Academy** dalam mengelola dokumen Google Drive, Google Sheets, Google Docs, papan pesan tim, dan jadwal penting kantor.

## Pembaruan Versi 1.3
1. **Login Dual-PIN (Staf & Admin):**
   - `OFFICE_PIN` (default: `2026`): Akses Staf untuk mencari, membuka, menyalin link, menambah dokumen baru, serta mengirim/membaca pesan tim.
   - `ADMIN_PIN` (default: `9988`): Akses penuh Admin termasuk mengedit/menghapus dokumen, menyematkan/menghapus pesan, mengatur divisi dinamis, mengelola deadline, serta Backup/Restore database.
2. **Pengingat Deadline & Jadwal Penting (Countdown Tracker):**
   - Menampilkan hitung mundur (`H-X hari`, `Besok`, `Hari Ini`) untuk agenda penting seperti pendaftaran batch N5/N4, ujian JLPT, pelaporan Disnaker, dan jadwal rapat.
3. **Manajemen Divisi Dinamis:**
   - Admin dapat menambah atau menghapus kategori divisi beserta warna grafiknya langsung dari **Panel Admin** tanpa mengubah kode.
4. **Backup & Restore Data (.json):**
   - Unduh seluruh data portal dalam satu klik dan pulihkan (*restore*) kapan saja.

## Cara Update ke GitHub (`sibaaacademy-web/workportal`)
1. Ekstrak file `sibaa-portal-v5.zip`.
2. Upload seluruh isi folder `sibaa-portal` ke *root* repository `sibaaacademy-web/workportal` di GitHub (timpa file lama).
3. Di dashboard Vercel, buka **Settings -> Environment Variables** dan tambahkan `ADMIN_PIN` (misalnya `9988`) serta `OFFICE_PIN` (misalnya `2026`), lalu klik **Redeploy**.
